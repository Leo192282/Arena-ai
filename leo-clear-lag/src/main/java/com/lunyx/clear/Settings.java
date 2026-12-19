package com.lunyx.clear;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.bukkit.Material;
import org.bukkit.configuration.file.FileConfiguration;

record Settings(boolean autoEnabled, int interval, int minAge, Set<Integer> warnings,
                Set<String> worlds, Set<Material> materials, boolean protectMetadata) {
    static Settings load(FileConfiguration config) { return load(config, Material::isItem); }
    static Settings load(FileConfiguration config, java.util.function.Predicate<Material> itemValidator) {
        int interval = config.getInt("interval-seconds", 600);
        int age = config.getInt("minimum-item-age-seconds", 120);
        if (interval < 30 || interval > 86400 || age < 1 || age > 86400) {
            throw new IllegalArgumentException("interval-seconds harus 30..86400 dan minimum-item-age-seconds 1..86400");
        }
        Set<Integer> warnings = new HashSet<>();
        for (int value : config.getIntegerList("warning-seconds")) {
            if (value <= 0 || value >= interval) throw new IllegalArgumentException("Setiap warning-seconds harus > 0 dan < interval-seconds");
            warnings.add(value);
        }
        Set<String> worlds = new HashSet<>();
        for (String world : config.getStringList("worlds")) {
            if (world.isBlank()) throw new IllegalArgumentException("Nama world tidak boleh kosong");
            worlds.add(world.toLowerCase(Locale.ROOT));
        }
        Set<Material> materials = new HashSet<>();
        List<String> names = config.getStringList("allowed-materials");
        if (names.isEmpty()) throw new IllegalArgumentException("allowed-materials harus berisi setidaknya satu material");
        for (String name : names) {
            Material m = Material.matchMaterial(name);
            if (m == null || !itemValidator.test(m) || m == Material.AIR || m == Material.CAVE_AIR || m == Material.VOID_AIR) throw new IllegalArgumentException("Material item tidak valid: " + name);
            materials.add(m);
        }
        return new Settings(config.getBoolean("auto-enabled", true), interval, age,
                Collections.unmodifiableSet(warnings), Collections.unmodifiableSet(worlds),
                Collections.unmodifiableSet(materials), config.getBoolean("protect-metadata", true));
    }
    boolean allowsWorld(String world) { return worlds.isEmpty() || worlds.contains(world.toLowerCase(Locale.ROOT)); }
    boolean eligible(Material material, boolean hasMetadata, int ageTicks) {
        return materials.contains(material) && (!protectMetadata || !hasMetadata) && ageTicks >= minAge * 20L;
    }
}
