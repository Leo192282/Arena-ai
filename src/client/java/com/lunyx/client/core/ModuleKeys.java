package com.lunyx.client.core;

import com.lunyx.client.module.Module;
import com.lunyx.client.module.ModuleManager;
import java.util.HashSet;
import java.util.Set;
import net.minecraft.client.Minecraft;
import org.lwjgl.glfw.GLFW;

/** Poll each bound key once per tick and toggle on its rising edge. */
public final class ModuleKeys {
    private final ModuleManager modules;
    private Set<Integer> previous = Set.of();
    public ModuleKeys(ModuleManager modules) { this.modules = modules; }
    public void tick(Minecraft client) {
        Set<Integer> pressed = new HashSet<>();
        if (client.isWindowActive()) {
            for (Module module : modules.all()) {
                int key = module.key();
                if (key >= GLFW.GLFW_KEY_SPACE && key <= GLFW.GLFW_KEY_LAST
                        && GLFW.glfwGetKey(client.getWindow().handle(), key) == GLFW.GLFW_PRESS) pressed.add(key);
            }
            if (client.screen == null) for (Module module : modules.all()) {
                if (pressed.contains(module.key()) && !previous.contains(module.key())) module.toggle();
            }
        }
        previous = pressed;
    }
}
