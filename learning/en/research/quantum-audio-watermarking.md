# Where should a quantum audio watermark go?

[Research](index.md) · [نسخه فارسی](https://javad-chaharlang.github.io/quantum-signal-lab/fa/research/quantum-audio-watermarking/)

Two masks can hide the same number of bits in a recording and produce different errors. One may change the waveform less. The other may leave more of the image intact after a disturbance. **Which positions should carry the watermark?**

This study uses a classical evolutionary search to select a pattern of wavelet coefficients. A quantum control register then specifies where to write and read bits. The pattern repeats across frames, while the message advances.

## From samples to candidate positions

The [QRDS representation](../audio/qrds.md) pairs each audio sample with its time address. [NEQR](../image/neqr.md) pairs each watermark pixel with its image coordinates. Before embedding, the Arnold transform rearranges the pixels in a reversible order.

A quantum discrete wavelet transform (QDWT) maps each audio frame to wavelet coefficients. Selected coefficients offer candidate positions in their least significant qubits. A binary mask marks which positions may carry a watermark bit.

## Choosing a mask with NSGA-II

Each candidate mask is a chromosome. The classical search evaluates two objectives at a given payload size.

- **Audio fidelity.** Maximize the signal-to-noise ratio (SNR) between the original and watermarked recordings.
- **Recovery under disturbance.** Minimize the bit error rate (BER) between the embedded and recovered messages.

NSGA-II ranks masks by dominance and preserves diversity along the Pareto front. Selection, crossover and mutation explore alternative patterns. A designer can set an acceptable error rate and choose the mask with the highest fidelity within that limit.

## Embedding and recovery

The chosen mask controls which coefficient bits receive the next part of the watermark. An inverse wavelet transform returns the modified frames to the time domain. Reusing the mask keeps its length independent of the number of frames.

The receiver aligns the frames, applies the same wavelet transform and reads the active positions in the agreed order. Reassembling the bits and reversing the pixel permutation recovers the watermark image.
