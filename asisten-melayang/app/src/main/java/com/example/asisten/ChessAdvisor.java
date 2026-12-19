package com.example.asisten;

import com.github.bhlangonijr.chesslib.Board;
import com.github.bhlangonijr.chesslib.Piece;
import com.github.bhlangonijr.chesslib.PieceType;
import com.github.bhlangonijr.chesslib.Side;
import com.github.bhlangonijr.chesslib.Square;
import com.github.bhlangonijr.chesslib.move.Move;
import java.util.List;

public final class ChessAdvisor {
    private ChessAdvisor() { }
    private static int value(Piece p) {
        if (p == Piece.NONE) return 0;
        switch (p.getPieceType()) {
            case PAWN: return 100; case KNIGHT: return 320; case BISHOP: return 330;
            case ROOK: return 500; case QUEEN: return 900; default: return 0;
        }
    }
    public static String advise(String placement, boolean white) {
        if (placement == null || !placement.matches("[prnbqkPRNBQK1-8/]+")) throw new IllegalArgumentException("Susunan papan tidak valid.");
        int whiteKings = 0, blackKings = 0;
        for (char c : placement.toCharArray()) { if (c == 'K') whiteKings++; if (c == 'k') blackKings++; }
        if (whiteKings != 1 || blackKings != 1) throw new IllegalArgumentException("Papan harus memiliki satu raja putih dan satu raja hitam.");
        String[] ranks = placement.split("/", -1);
        if (ranks.length != 8) throw new IllegalArgumentException("Papan harus memiliki delapan baris.");
        for (int r = 0; r < 8; r++) {
            int width = 0;
            for (char c : ranks[r].toCharArray()) {
                if (c >= '1' && c <= '8') width += c - '0'; else { width++; if ((r == 0 || r == 7) && (c == 'p' || c == 'P')) throw new IllegalArgumentException("Pion tidak boleh berada di baris pertama atau terakhir."); }
            }
            if (width != 8) throw new IllegalArgumentException("Setiap baris harus berisi delapan petak.");
        }
        Board board = new Board();
        board.loadFromFen(placement + (white ? " w - - 0 1" : " b - - 0 1"));
        Side moving = board.getSideToMove();
        Square otherKing = board.getKingSquare(moving.flip());
        if (board.squareAttackedBy(otherKing, moving) != 0) throw new IllegalArgumentException("Posisi tidak sah: raja lawan sedang diserang saat giliran ini.");
        List<Move> moves = board.legalMoves();
        if (moves.isEmpty()) return board.isKingAttacked() ? "Skakmat: tidak ada langkah legal." : "Seri pat: tidak ada langkah legal.";
        Move best = null; int bestScore = Integer.MIN_VALUE; String reason = "";
        for (Move move : moves) {
            Piece captured = board.getPiece(move.getTo());
            int score = value(captured);
            String why = captured != Piece.NONE ? "menangkap bidak lawan (nilai material perkiraan " + (score / 100.0) + ")" : "mempertahankan material";
            if (move.getPromotion() != Piece.NONE) { score += value(move.getPromotion()) - 100; why += " dan promosi"; }
            if (!board.doMove(move, true)) continue;
            if (board.isMated()) { score += 100000; why = "skakmat"; }
            else if (board.isKingAttacked()) { score += 35; why += " dan memberi skak"; }
            // Penalize the best immediate legal recapture on the destination square.
            int risk = 0;
            for (Move reply : board.legalMoves()) {
                if (reply.getTo().equals(move.getTo())) risk = Math.max(risk, value(board.getPiece(reply.getTo())));
            }
            if (risk > 0 && score < 100000) { score -= risk; why += "; tujuan bisa ditangkap pada balasan berikutnya"; }
            board.undoMove();
            if (score > bestScore) { bestScore = score; best = move; reason = why; }
        }
        if (best == null) return "Tidak ada langkah yang dapat dianalisis.";
        return "Saran: " + best.toString() + "\nAlasan: " + reason + ".\nAnalisis sederhana satu langkah; bukan jaminan langkah terbaik. Rokade dan en passant tidak dianalisis karena riwayat tidak dimasukkan.";
    }
}
