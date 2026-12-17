package com.lunyx.client.setting;

import java.util.function.BooleanSupplier;

/** GLFW key code; -1 means unbound. */
public final class KeybindSetting extends Setting<Integer> {
    public KeybindSetting(String name, int value, BooleanSupplier visible) { super(name, value, visible); }
    @Override public void set(Integer value) {
        if (value == null || value < -1) throw new IllegalArgumentException("Invalid key code");
        this.value = value;
    }
    @Override public void parse(String value) { set(Integer.parseInt(value)); }
}
