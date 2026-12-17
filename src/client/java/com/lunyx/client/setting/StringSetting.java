package com.lunyx.client.setting;

import java.util.function.BooleanSupplier;

public final class StringSetting extends Setting<String> {
    public StringSetting(String name, String value, BooleanSupplier visible) { super(name, value, visible); }
    @Override public void set(String value) { this.value = java.util.Objects.requireNonNull(value); }
    @Override public void parse(String value) { set(value); }
}
