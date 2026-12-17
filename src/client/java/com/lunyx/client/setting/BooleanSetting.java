package com.lunyx.client.setting;

import java.util.function.BooleanSupplier;

public final class BooleanSetting extends Setting<Boolean> {
    public BooleanSetting(String name, boolean value, BooleanSupplier visible) { super(name, value, visible); }
    public BooleanSetting(String name, boolean value) { this(name, value, () -> true); }
    @Override public void set(Boolean value) { this.value = java.util.Objects.requireNonNull(value); }
    @Override public void parse(String value) {
        if (!value.equalsIgnoreCase("true") && !value.equalsIgnoreCase("false")) throw new IllegalArgumentException("Expected true or false");
        set(Boolean.parseBoolean(value));
    }
}
