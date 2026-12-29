package volthold.game;

import java.io.BufferedInputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/**
 * Keeps the game inside the app up to date. live.txt lists every game file with its SHA-256. When the
 * online list has a higher build number, only the changed files are downloaded, and the new build is used
 * only after every file has arrived and matches. Plain Java, so it can be tested without a phone.
 */
class Live {
    /** Opens a file of the game that was packed into the app. */
    interface Packed { InputStream open(String path) throws IOException; }

    static class Build {
        int number;
        final Map<String, String> files = new TreeMap<>();
        byte[] text;
    }

    private static final int MAX_FILE = 20 << 20;
    private final Packed packed;
    private final File dir;
    private final String base;
    private final Build shipped;
    private volatile Build active;

    Live(Packed packed, File dir, String base) throws IOException {
        this.packed = packed; this.dir = dir; this.base = base;
        dir.mkdirs();
        shipped = parse(read(packed.open("live.txt")));
        active = shipped;
        try {
            Build b = parse(read(new FileInputStream(new File(dir, "live.txt"))));
            if (b.number > shipped.number && complete(b)) active = b;
        } catch (IOException e) { /* no update downloaded yet: play the packed one */ }
        if (active == shipped) tidy();
    }

    int number() { return active.number; }

    /** A game file of the build in use. */
    InputStream open(String path) throws IOException {
        Build b = active;
        if (path.equals("live.txt")) return new ByteArrayInputStream(b.text);
        String hash = b.files.get(path);
        if (hash == null) throw new IOException("Not part of the game: " + path);
        return hash.equals(shipped.files.get(path)) ? packed.open(path) : new BufferedInputStream(new FileInputStream(new File(dir, hash)));
    }

    /** Downloads a newer build if there is one. Returns it ready to use, or null. Call off the main thread. */
    synchronized Build fetch() throws IOException {
        Build b = parse(download("live.txt"));
        if (b.number <= active.number) return null;
        for (Map.Entry<String, String> f : b.files.entrySet()) {
            File to = new File(dir, f.getValue());
            if (f.getValue().equals(shipped.files.get(f.getKey())) || to.exists()) continue;
            byte[] data = download(f.getKey());
            if (!sha(data).equals(f.getValue())) throw new IOException("Not the listed version yet: " + f.getKey());
            write(to, data);
        }
        return b;
    }

    /** Switch to a downloaded build. Reload the page afterwards. */
    synchronized void use(Build b) throws IOException {
        write(new File(dir, "live.txt"), b.text);
        active = b;
        tidy();
    }

    private boolean complete(Build b) {
        for (Map.Entry<String, String> f : b.files.entrySet()) if (!f.getValue().equals(shipped.files.get(f.getKey())) && !new File(dir, f.getValue()).exists()) return false;
        return true;
    }

    private void tidy() {
        Set<String> keep = new HashSet<>(active.files.values());
        if (active != shipped) keep.add("live.txt");
        File[] all = dir.listFiles();
        if (all != null) for (File f : all) if (!keep.contains(f.getName())) f.delete();
    }

    static Build parse(byte[] text) throws IOException {
        Build b = new Build(); b.text = text;
        for (String line : new String(text, "UTF-8").split("\n")) {
            line = line.trim();
            if (line.isEmpty()) continue;
            if (line.matches("build [0-9]{1,9}")) b.number = Integer.parseInt(line.substring(6));
            else if (line.matches("[0-9a-f]{64} [A-Za-z0-9_./-]+") && !line.contains("..")) b.files.put(line.substring(65), line.substring(0, 64));
            else throw new IOException("Not a build list");
        }
        if (b.number < 1 || !b.files.containsKey("index.html")) throw new IOException("Not a build list");
        return b;
    }

    private byte[] download(String path) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(base + path).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException(c.getResponseCode() + " for " + path);
            return read(c.getInputStream());
        } finally { c.disconnect(); }
    }

    private static byte[] read(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] k = new byte[16384];
            for (int n; (n = in.read(k)) > 0; ) { o.write(k, 0, n); if (o.size() > MAX_FILE) throw new IOException("Too big"); }
            return o.toByteArray();
        } finally { in.close(); }
    }

    private static void write(File to, byte[] data) throws IOException {
        File part = new File(to.getPath() + ".part");
        try (FileOutputStream o = new FileOutputStream(part)) { o.write(data); o.getFD().sync(); }
        if (!part.renameTo(to)) throw new IOException("Could not save " + to.getName());
    }

    private static String sha(byte[] data) throws IOException {
        try {
            StringBuilder s = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(data)) s.append(String.format("%02x", b));
            return s.toString();
        } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
    }
}
