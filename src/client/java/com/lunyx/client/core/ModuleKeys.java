package com.lunyx.client.core;

import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import com.mojang.blaze3d.platform.InputConstants;
import java.util.LinkedHashMap;
import java.util.Map;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingContext;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingHelper;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;

/** Uses Minecraft's input system instead of a platform-specific native backend. */
public final class ModuleKeys {
    private final Map<Module, KeyMapping> keys = new LinkedHashMap<>();
    private final Map<Module, Integer> applied = new LinkedHashMap<>();
    public ModuleKeys(ModuleManager modules) {
        for (Module module : modules.all()) {
            KeyMapping key = KeyMappingHelper.registerKeyMapping(new KeyMapping(
                    "key.lunyx." + module.name().toLowerCase(java.util.Locale.ROOT),
                    InputConstants.Type.KEYBOARD, module.key(), KeyMapping.Category.MISC), KeyMappingContext.IN_GAME);
            keys.put(module, key);
            applied.put(module, module.key());
        }
    }
    public void tick(Minecraft client) {
        boolean changed = false;
        for (var entry : keys.entrySet()) {
            Module module = entry.getKey();
            KeyMapping mapping = entry.getValue();
            if (!applied.get(module).equals(module.key())) {
                mapping.setKey(InputConstants.Type.KEYBOARD.getOrCreate(module.key()));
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
