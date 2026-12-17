package com.lunyx.client.setting;

import java.util.Objects;
import java.util.function.BooleanSupplier;

public abstract class Setting<T> {
    private final String name;
    private final BooleanSupplier visible;
    protected T value;

    protected Setting(String name, T value, BooleanSupplier visible) {
        this.name = Objects.requireNonNull(name);
        this.value = Objects.requireNonNull(value);
        this.visible = Objects.requireNonNull(visible);
    }
    public String name() { return name; }
    public T get() { return value; }
    public boolean visible() { return visible.getAsBoolean(); }
    public abstract void set(T value);
    public abstract void parse(String value);
}
