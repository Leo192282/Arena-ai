package com.lunyx.client.core;

import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import com.mojang.blaze3d.platform.InputConstants;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingContext;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingHelper;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;

/** Uses Minecraft's input system instead of a platform-specific native backend. */
public final class ModuleKeys {
    // Minecraft 26.4 uses SDL scancodes, whose keyboard state has 512 entries.
    static final int SCANCODE_COUNT = 512;
    private final Map<Module, KeyMapping> keys = new LinkedHashMap<>();
    private final Map<Module, Integer> applied = new LinkedHashMap<>();

    public ModuleKeys(ModuleManager modules) {
        for (Module module : modules.all()) {
            KeyMapping key = KeyMappingHelper.registerKeyMapping(new KeyMapping(
                    "key.lunyx." + module.name().toLowerCase(Locale.ROOT),
                    InputConstants.Type.KEYBOARD, safeCode(module.key(), InputConstants.UNKNOWN.getValue()),
                    KeyMapping.Category.MISC), KeyMappingContext.IN_GAME);
            keys.put(module, key);
            applied.put(module, module.key());
        }
    }

    /** Convert legacy -1 and out-of-range profile values to Minecraft's unbound sentinel. */
    static int safeCode(int code, int unknown) {
        return code < 0 || code >= SCANCODE_COUNT ? unknown : code;
    }

    /** Repair only Lunyx mappings left in options.txt by the previous release. */
    public void repairLegacyMappings(Minecraft client) {
        boolean changed = false;
        for (KeyMapping mapping : keys.values()) {
            InputConstants.Key bound = KeyMappingHelper.getBoundKeyOf(mapping);
            int code = bound.getValue();
            if (code < 0 || code >= SCANCODE_COUNT) {
                mapping.setKey(InputConstants.UNKNOWN);
                changed = true;
            }
        }
        if (changed) {
            KeyMapping.resetMapping();
            client.options.save();
        }
    }

    public void tick(Minecraft client) {
        repairLegacyMappings(client);
        boolean changed = false;
        for (var entry : keys.entrySet()) {
            Module module = entry.getKey();
            KeyMapping mapping = entry.getValue();
            if (!applied.get(module).equals(module.key())) {
                int code = safeCode(module.key(), InputConstants.UNKNOWN.getValue());
                mapping.setKey(InputConstants.Type.KEYBOARD.getOrCreate(code));
                applied.put(module, module.key());
                changed = true;
            }
            while (mapping.consumeClick()) {
                if (client.player != null && client.gui.screen() == null) module.toggle();
            }
        }
        if (changed) KeyMapping.resetMapping();
    }
}
