# Quantum machine learning

<div class="section-model model-chip" aria-hidden="true"></div>

[**Interactive lab roadmap and 24-day schedule**](lab-plan.md)

Which part of the model learns from the data? With a fixed feature map only the classifier adapts. In the trainable patch QCNN the prediction error also updates circuit angles.

1. Start with [Quantum Vision Lab](../image/vision.md) to compare a CNN, fixed quanvolution and a patch QCNN under finite sampling.
2. Explore the [architecture comparison](architectures.md) to isolate the effect of pixel pairing and the placement of a quantum layer.
3. Choose a task-specific classical control before fitting a new model.

## Next experiments

For [audio](../audio/index.md), separate source recordings before splitting them into frames. For steganalysis, keep each cover and its stego derivatives in the same split. These are future experiments beyond the current image benchmark.


## Quantum AI research paths

- **Quantum machine learning** · [Feature encoding](../fundamentals/12.md) and [variational learning](../fundamentals/14.md). Kernel and QSVM lessons are planned.
- **Deep and hybrid learning** · [Vision models](../image/vision.md) and [patch layouts](architectures.md). Follow the [training schedule](lab-plan.md) for loss, gradients and optimization.
- **AI for Quantum** · [Measurement budget research](../research/projects.md). Resource prediction and circuit configuration selection are future labs.
- **Applications** · [Image experiments](../image/vision.md) are available. Audio and [security](../security/index.md) extensions are planned.
