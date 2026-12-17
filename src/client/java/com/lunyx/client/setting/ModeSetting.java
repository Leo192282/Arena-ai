package com.lunyx.client.setting;

import java.util.List;
import java.util.function.BooleanSupplier;

public final class ModeSetting extends Setting<String> {
    private final List<String> modes;
    public ModeSetting(String name, String initial, List<String> modes, BooleanSupplier visible) {
        super(name, initial, visible);
        this.modes = List.copyOf(modes);
        set(initial);
    }
    public List<String> modes() { return modes; }
    @Override public void set(String value) {
        this.value = modes.stream().filter(mode -> mode.equalsIgnoreCase(value)).findFirst().orElseThrow(() -> new IllegalArgumentException("Unknown mode: " + value));
    }
    @Override public void parse(String value) { set(value); }
}
