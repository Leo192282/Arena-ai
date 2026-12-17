package com.lunyx.client.setting;

import java.util.function.BooleanSupplier;

/** Stores ARGB colors as a 32-bit integer. */
public final class ColorSetting extends Setting<Integer> {
    public ColorSetting(String name, int value, BooleanSupplier visible) { super(name, value, visible); }
    @Override public void set(Integer value) { this.value = java.util.Objects.requireNonNull(value); }
    @Override public void parse(String value) {
        String hex = value.startsWith("#") ? value.substring(1) : value;
        if (hex.length() != 8) throw new IllegalArgumentException("Expected #AARRGGBB");
        set((int) Long.parseLong(hex, 16));
    }
}
