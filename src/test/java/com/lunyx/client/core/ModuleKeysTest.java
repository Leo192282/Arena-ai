package com.lunyx.client.core;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;

class ModuleKeysTest {
    @Test void legacyAndOutOfRangeCodesBecomeUnbound() {
        assertEquals(0, ModuleKeys.safeCode(-1, 0));
        assertEquals(0, ModuleKeys.safeCode(-200, 0));
        assertEquals(0, ModuleKeys.safeCode(512, 0));
        assertEquals(0, ModuleKeys.safeCode(Integer.MAX_VALUE, 0));
        assertEquals(11, ModuleKeys.safeCode(11, 0));
        assertEquals(511, ModuleKeys.safeCode(511, 0));
        assertEquals(0, ModuleKeys.safeCode(0, 0));
    }
}
