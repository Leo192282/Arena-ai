package com.example.asisten;
import org.junit.Test;
import static org.junit.Assert.*;
public class ChessAdvisorTest {
    @Test public void openingHasSuggestion() { assertTrue(ChessAdvisor.advise("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR",true).startsWith("Saran:")); }
    @Test public void missingKingRejected() { try { ChessAdvisor.advise("8/8/8/8/8/8/8/8",true); fail(); } catch (IllegalArgumentException expected) { } }
    @Test public void mateRecognized() { assertTrue(ChessAdvisor.advise("7k/6Q1/6K1/8/8/8/8/8",false).contains("Skakmat")); }
}
