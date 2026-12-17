package com.lunyx.client.util;

import com.mojang.blaze3d.platform.InputConstants;
import java.lang.reflect.Modifier;
import java.util.Locale;

public final class Keys {
    private Keys() { throw new AssertionError(); }
    public static int parse(String input) {
        String name = input.toUpperCase(Locale.ROOT).replace('-', '_');
        if (name.equals("NONE") || name.equals("UNBOUND")) return -1;
        name = switch (name) {
            case "RIGHT_SHIFT" -> "RSHIFT";
            case "LEFT_SHIFT" -> "LSHIFT";
            case "RIGHT_CONTROL", "RIGHT_CTRL" -> "RCONTROL";
            case "LEFT_CONTROL", "LEFT_CTRL" -> "LCONTROL";
            case "RIGHT_ALT" -> "RALT";
            case "LEFT_ALT" -> "LALT";
            default -> name;
        };
        try {
            var field = InputConstants.class.getField("KEY_" + name);
            if (field.getType() == int.class && Modifier.isStatic(field.getModifiers())) return field.getInt(null);
        } catch (ReflectiveOperationException ignored) {
            // Invalid symbolic key name.
        }
        throw new IllegalArgumentException("Unknown key: " + input + " (use e.g. R, RIGHT_SHIFT, F6, or NONE)");
    }
}
