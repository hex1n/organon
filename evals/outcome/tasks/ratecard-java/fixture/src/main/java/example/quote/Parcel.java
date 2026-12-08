package example.quote;

/**
 * A parcel to quote. Weight in grams, dimensions in whole centimetres.
 * The declared value may be null when the sender declares none.
 */
public record Parcel(int weightGrams, int lengthCm, int widthCm, int heightCm, Money declaredValue) {
    public Parcel {
        if (weightGrams <= 0) {
            throw new IllegalArgumentException("weight must be positive");
        }
        if (lengthCm <= 0 || widthCm <= 0 || heightCm <= 0) {
            throw new IllegalArgumentException("dimensions must be positive");
        }
    }
}
