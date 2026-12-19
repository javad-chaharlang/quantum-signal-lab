# Where should a quantum audio watermark go?

[Research](index.md) · [نسخه فارسی](https://javad-chaharlang.github.io/quantum-signal-lab/fa/research/quantum-audio-watermarking/)

Imagine hiding a small ownership mark in a recording. Moving a few bits to different wavelet coefficients might preserve the waveform more closely, yet leave more errors in the recovered image after a disturbance. **For a fixed message length, which positions offer the best balance between audio fidelity and image recovery?**

<figure style="max-width:760px;margin:1.6rem auto;text-align:center">
<a href="https://javad-chaharlang.github.io/quantum-signal-lab/research/assets/watermarking.svg" target="_blank" rel="noopener"><img src="https://javad-chaharlang.github.io/quantum-signal-lab/research/assets/watermarking.svg" width="1254" height="1254" style="display:block;width:100%;height:auto;border-radius:14px" alt="QRDS audio and NEQR watermark, NSGA-II mask selection, embedding and image recovery"></a>
<figcaption>Follow the audio in turquoise and the watermark in gold. The highlighted point on the conceptual Pareto front selects the mask shared by embedding and extraction. <a href="https://javad-chaharlang.github.io/quantum-signal-lab/research/assets/watermarking.svg" target="_blank" rel="noopener">View full size</a></figcaption>
</figure>

## 1. Prepare the two inputs

**Audio path.** Splitting a recording into overlapping frames lets the encoder apply a common rule to successive sections. In [QRDS](../audio/qrds.md), a time register identifies the sample within a frame. A separate value register holds its fixed-point amplitude. This separation lets the circuit select a position and operate on the corresponding value bits.

**Image path.** In [NEQR](../image/neqr.md), each spatial address is associated with a grayscale intensity. A reversible Arnold permutation rearranges the pixel positions. The order in which the encoder visits those pixels and reads their intensity bits defines the message stream. The receiver needs the same ordering convention and permutation parameters.

## 2. Identify candidate wavelet positions

The quantum discrete wavelet transform (QDWT) describes the signal at different scales. Approximation coefficients capture broad trends, while detail coefficients respond to local changes. The method considers a subset of the detail coefficients for embedding.

A candidate position pairs a **coefficient address with a bit position in its value**. Changing the least significant qubit (qLSB) changes the coefficient by a small quantization step. The effect of that step on the reconstructed waveform depends on the coefficient and the signal. This is why the encoder evaluates fidelity after the inverse transform.

## 3. Represent a placement rule as a chromosome

The encoder lists the eligible positions in a fixed order. One binary gene per position enables or disables the corresponding write operation. Together the genes form the embedding mask.

**The mask repeats while the message advances.** Suppose the first and third positions are active. In the first frame they carry the first two message bits. In the next frame the same positions carry the next two bits. The receiver follows the same sequence. Chromosome length therefore depends on the candidate list per frame and stays constant as the recording grows.

The number of active positions determines the raw capacity per frame. A fair comparison requires every candidate mask to accommodate the same payload within the available frames.

## 4. Evaluate the masks and select a trade-off

The classical optimizer, NSGA-II, starts with a population of masks. For each mask, the evaluation simulates embedding, audio reconstruction and message recovery under disturbances. It tracks two objectives separately.

- **Audio fidelity (SNR).** Compare the energy of the original recording with the energy of the difference between the original and watermarked recordings. A higher ratio indicates less error energy. Audibility requires a separate perceptual assessment.
- **Recovery error (BER).** Compare the recovered bits with the original payload. A smaller fraction of incorrect bits indicates better recovery.

One simulated disturbance flips a payload bit. Another forces a targeted position to zero. A reset changes the value only if the original bit was one. Averaging over repeated random trials reduces the influence of any single disturbance pattern.

One mask dominates another if it performs at least as well on both objectives and better on at least one. NSGA-II ranks masks using this relation. Crowding distance helps retain distinct alternatives, while crossover and mutation generate new patterns.

The estimated Pareto front leaves a decision for the application designer. For example, set an upper bound on the acceptable bit error rate, then select the highest-fidelity mask among the qualifying alternatives.

## 5. Control embedding and reconstruct the recording

The selected mask populates the control register. At an inactive position the coefficient bit retains its value. At an active position the logical output takes the next payload bit. A reversible implementation must preserve the information displaced by that write.

The inverse wavelet transform returns the modified coefficients to time-domain samples. Overlap-add reconstruction then sums the overlapping portions of successive frames at their corresponding time offsets to form the watermarked recording.

## 6. Extract the bits and recover the image

The receiver aligns frame boundaries and applies the same wavelet transform and coefficient ordering. Even with the correct mask, a shift in the frame boundary can put a different coefficient at the expected address.

In the extraction circuit, the mask bit and the coefficient bit control a Toffoli gate. Its target starts at zero and flips to one only when both controls are one. The receiver skips inactive positions when assembling the stream, so an unused target cannot be mistaken for a genuine zero in the message.

Finally, the receiver groups the bits into pixel intensities and applies the inverse Arnold permutation to restore the spatial layout. With the selected mask, alignment and ordering rules available, the receiver can recover the image without rerunning the evolutionary search.
