package com.lunyx.client.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import com.lunyx.client.setting.Setting;
import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Stream;

/** Stores profiles in a single directory and rejects path traversal in names. */
public final class Profiles {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private final Path directory;
    private final ModuleManager modules;
    private final Set<String> friends = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);

    public Profiles(Path gameDir, ModuleManager modules) {
        this.directory = gameDir.resolve("lunyx").resolve("configs");
        this.modules = modules;
    }
    public Set<String> friends() { return friends; }
    private Path file(String name) {
        if (!name.matches("[A-Za-z0-9_-]{1,64}")) throw new IllegalArgumentException("Profile name must contain only letters, numbers, _ or -");
        return directory.resolve(name + ".json");
    }
    public boolean exists(String name) { return Files.isRegularFile(file(name)); }
    public List<String> list() throws IOException {
        if (!Files.isDirectory(directory)) return List.of();
        try (Stream<Path> files = Files.list(directory)) {
            return files.filter(Files::isRegularFile).map(path -> path.getFileName().toString())
                    .filter(name -> name.endsWith(".json")).map(name -> name.substring(0, name.length() - 5)).sorted().toList();
        }
    }
    public void delete(String name) throws IOException { Files.delete(file(name)); }
    public void save(String name) throws IOException {
        Path target = file(name);
        Files.createDirectories(directory);
        JsonObject root = new JsonObject();
        JsonObject moduleData = new JsonObject();
        for (Module module : modules.all()) {
            JsonObject data = new JsonObject();
            data.addProperty("enabled", module.enabled());
            data.addProperty("key", module.key());
            JsonObject settings = new JsonObject();
            for (Setting<?> setting : module.settings()) settings.add(setting.name(), GSON.toJsonTree(setting.get()));
            data.add("settings", settings);
            moduleData.add(module.name(), data);
        }
        root.add("modules", moduleData);
        root.add("friends", GSON.toJsonTree(friends));
        Path temp = Files.createTempFile(directory, ".profile-", ".tmp");
        try {
            Files.writeString(temp, GSON.toJson(root), StandardCharsets.UTF_8);
            try { Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE); }
            catch (AtomicMoveNotSupportedException e) { Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING); }
        } finally { Files.deleteIfExists(temp); }
    }
    public void load(String name) throws IOException {
        JsonObject root;
        try (Reader reader = Files.newBufferedReader(file(name), StandardCharsets.UTF_8)) {
            root = JsonParser.parseReader(reader).getAsJsonObject();
        }
        JsonObject data = root.getAsJsonObject("modules");
        if (data != null) for (Module module : modules.all()) {
            if (!data.has(module.name())) continue;
            JsonObject saved = data.getAsJsonObject(module.name());
            if (saved.has("key")) module.key(saved.get("key").getAsInt());
            JsonObject settings = saved.getAsJsonObject("settings");
            if (settings != null) for (Setting<?> setting : module.settings()) {
                JsonElement value = settings.get(setting.name());
                if (value != null && value.isJsonPrimitive()) setting.parse(settingValue(setting, value));
            }
            if (saved.has("enabled")) module.setEnabled(saved.get("enabled").getAsBoolean());
        }
        if (root.has("friends")) {
            Set<String> loaded = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
            root.getAsJsonArray("friends").forEach(element -> loaded.add(element.getAsString()));
            friends.clear(); friends.addAll(loaded);
        }
    }
    private static String settingValue(Setting<?> setting, JsonElement value) {
        if (setting instanceof com.lunyx.client.setting.ColorSetting) return String.format("%08X", value.getAsInt());
        return value.getAsString();
    }
}
