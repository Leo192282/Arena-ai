package com.lunyx.clear;

import static org.junit.jupiter.api.Assertions.*;
import java.util.List;
import org.bukkit.Material;
import org.bukkit.configuration.file.YamlConfiguration;
import org.junit.jupiter.api.Test;

class SettingsTest {
    private YamlConfiguration config() {
        var c = new YamlConfiguration();
        c.set("interval-seconds", 600); c.set("minimum-item-age-seconds", 120);
        c.set("warning-seconds", List.of(60, 10)); c.set("allowed-materials", List.of("COBBLESTONE", "DIRT"));
        return c;
    }
    @Test void filtersByTypeAgeAndMetadata() {
        Settings s = Settings.load(config());
        assertTrue(s.eligible(Material.COBBLESTONE, false, 2400));
        assertFalse(s.eligible(Material.COBBLESTONE, false, 2399));
        assertFalse(s.eligible(Material.DIRT, true, 5000));
        assertFalse(s.eligible(Material.DIAMOND, false, 5000));
    }
    @Test void worldsAreCaseInsensitiveAndEmptyMeansAll() {
        var c = config(); assertTrue(Settings.load(c).allowsWorld("world_nether"));
        c.set("worlds", List.of("World")); var s = Settings.load(c);
        assertTrue(s.allowsWorld("WORLD")); assertFalse(s.allowsWorld("world_nether"));
    }
    @Test void rejectsUnsafeConfiguration() {
        var c = config(); c.set("allowed-materials", List.of()); var empty = c; assertThrows(IllegalArgumentException.class, () -> Settings.load(empty));
        c = config(); c.set("allowed-materials", List.of("NO_SUCH_ITEM")); var invalidMaterial = c; assertThrows(IllegalArgumentException.class, () -> Settings.load(invalidMaterial));
        c = config(); c.set("warning-seconds", List.of(600)); var invalidWarning = c; assertThrows(IllegalArgumentException.class, () -> Settings.load(invalidWarning));
    }
}
