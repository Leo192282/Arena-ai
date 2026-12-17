package com.lunyx.client.util;

import java.lang.reflect.Modifier;
import java.util.Locale;
import org.lwjgl.glfw.GLFW;

public final class Keys {
    private Keys() { throw new AssertionError(); }
    public static int parse(String input) {
        String name = input.toUpperCase(Locale.ROOT);
        if (name.equals("NONE") || name.equals("UNBOUND")) return -1;
        name = name.replace('-', '_');
        try {
            var field = GLFW.class.getField("GLFW_KEY_" + name);
            if (field.getType() == int.class && Modifier.isStatic(field.getModifiers())) {
                int key = field.getInt(null);
                if (key >= GLFW.GLFW_KEY_SPACE && key <= GLFW.GLFW_KEY_LAST) return key;
            }
        } catch (ReflectiveOperationException ignored) {
            // The command accepts GLFW symbolic names, not arbitrary field names.
        }
        throw new IllegalArgumentException("Unknown key: " + input + " (use e.g. R, RIGHT_SHIFT, F6, or NONE)");
    }
}
