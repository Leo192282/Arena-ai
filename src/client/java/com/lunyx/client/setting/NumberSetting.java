package com.lunyx.client.setting;

import java.util.function.BooleanSupplier;

public final class NumberSetting extends Setting<Double> {
    private final double min, max, step;
    public NumberSetting(String name, double value, double min, double max, double step, BooleanSupplier visible) {
        super(name, value, visible);
        if (!Double.isFinite(min) || !Double.isFinite(max) || !Double.isFinite(step) || min > max || step <= 0) throw new IllegalArgumentException("Invalid range");
        this.min = min; this.max = max; this.step = step;
        set(value);
    }
    public double min() { return min; }
    public double max() { return max; }
    public double step() { return step; }
    @Override public void set(Double value) {
        if (value == null || !Double.isFinite(value)) throw new IllegalArgumentException("Expected a finite number");
        double clamped = Math.max(min, Math.min(max, value));
        this.value = Math.max(min, Math.min(max, min + Math.round((clamped - min) / step) * step));
    }
    @Override public void parse(String value) { set(Double.parseDouble(value)); }
}
