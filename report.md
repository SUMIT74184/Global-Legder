# GPT‑6.3 Astra and the Clues We Leave Behind
## What shredded paper, dice rolls, phone gestures and handwriting reveal about multimodal AI

**Author:** Sumit Rai  
**Draft date:** 19 December 2026  
**Version:** 0.2  
**Category:** Artificial Intelligence, Technology & Security

---

## About the Author

Sumit Rai prepared this report for The Global Ledger.

## Disclaimer

This independent desk report draws on public documentation, research and reporting. It presents no original experimental results.

## Table of Contents

1. Executive Summary
2. Introduction
3. Research Objectives
4. Research Methodology
5. Background and Context
6. Current Developments
7. Technical Analysis
8. Case Studies
9. Risk Assessment
10. Proposed Safety Framework
11. Regulatory Landscape
12. Key Findings
13. Recommendations
14. Research Limitations
15. Conclusion
16. References
17. Appendix

---

## 01. Executive Summary

OpenAI’s GPT‑6.3 Astra can reason about sound and motion in uploaded recordings. A written transcript loses the scrape of a pen or the interval between two impacts. A handful of still images can lose the order and speed of a gesture. Astra can use evidence from those channels together and revisit short segments at a higher frame rate. These are documented capabilities of the product. The public descriptions leave the exact model architecture and the mechanisms behind individual viral demonstrations unresolved.[^1][^2][^3]

This report examines four demonstrations against earlier computer vision, handwriting recognition and mechanics research. In the shredded-paper example, the image contains pieces of the original print. The task is to determine where those pieces belong and distinguish supported text from plausible completion. Handwriting is a different problem because the page can be out of shot while movement and contact sounds remain. A reported phone PIN test raises a similar privacy question about visible motion during credential entry. The dice example has the weakest basis for a general claim. A rattle can signal impacts while leaving the final face uncertain, and a correct guess on one clip is compatible with chance.[^4][^5][^6][^7][^8][^9]

The practical recommendation is to treat recordings as potentially sensitive even when obvious secrets are out of view. For benign research tasks, evaluate predictions against independently recorded answers, count failures and compare audio-only, video-only and combined inputs.

**Keywords:** GPT‑6.3 Astra, multimodal AI, acoustics, rigid-body dynamics, handwriting recognition, document reconstruction, privacy.

## 02. Introduction

A shredder cuts the relationships between pieces of a page while leaving some of the ink intact. A camera that misses a page can still record the writer’s hand. Both examples pose an **inverse problem**. The observer starts with incomplete measurements and asks what hidden object or action could have produced them. Several explanations may fit the same evidence.[^4][^5][^6][^10]

## 03. Research Objectives

- Identify the audio, video and image capabilities OpenAI publicly documents.
- Explain the optics, acoustics and mechanics that govern what a recording can preserve.
- Assess what each demonstration supports and what would require independent validation.

## 04. Research Methodology

This report uses OpenAI documentation for product claims, open research for comparable methods and physics, and public reporting for descriptions of the demonstrations. The evidence is assessed by checking whether the desired answer was hidden, whether a comparison or baseline was available, and whether the setup and reported outcomes support repeatable conclusions. The cases were reviewed from public accounts.

## 05. Background and Context

Shredded-document reconstruction predates Astra. A 2020 CVPR paper by Paixão and colleagues used learned similarity between neighboring fragment margins and an optimization step to assemble mixed strip-shredded pages. Strip-shredded pages provide a useful comparison for the cross-cut demo, which has a different fragment geometry. Handwriting research likewise predates the release. A camera-based study extracted pen-tip trajectories, and the CHI 2018 Pentelligence project combined motion and writing sounds with sensors on a pen.[^4][^6][^10]

## 06. Current Developments

OpenAI released GPT‑6.3 Astra on 11 December 2026. It documents native audio input and a video understanding tool in the API. In its launch illustration, the company reports that the model estimated a tennis ball’s three-dimensional path in a synthetic clip by combining visible motion with the timing of racket strikes. The example shows how an acoustic event can anchor the timing of a visual estimate.[^1][^2][^11]

### What changed on long video?

On LVBench, OpenAI reports 89.5% correct for GPT‑6.2 Astra and 90.6% for GPT‑6.3 Astra with perception. The gain was 1.1 percentage points. The larger change was cost per answer in that evaluation, from $5.11 to $0.26. These figures measure answers to questions about hour-long videos. None of the four demonstrations below has an equivalent published Astra score in the sources reviewed.[^1][^20]

```mermaid
xychart-beta
    title "How often did Astra answer a long-video question correctly?"
    x-axis ["GPT-6.2 Astra", "GPT-6.3 Astra with perception"]
    y-axis "Percent" 0 --> 100
    bar [89.5, 90.6]
```

*LVBench questions about hour-long videos. Values are percentages of questions answered correctly in OpenAI’s evaluation.*

## 07. Technical Analysis

### 7.1 System Architecture

OpenAI says Astra can encode several video frames together, reducing the token cost compared with encoding frames individually. The model can revisit a short section at a higher frame rate or listen again to a short passage. Native audio gives it access to events such as impacts and background sounds that a speech transcript can omit. The public documentation describes these capabilities at the product level. It leaves the exact layer design, training data for these tasks and the algorithm executed in each demo unspecified.[^1][^2][^3]

### 7.2 Technical Vulnerabilities

The phone example concerns information revealed by the recording environment. A camera projects three-dimensional motion into a two-dimensional image. Viewpoint, occlusion and motion blur determine how much of that motion survives. The same recording can therefore reveal physical activity even when it contains no readable display. The reported PIN experiment concerns inference from such footage. The cited accounts supply no evidence of a cryptographic break.[^5][^10]

### 7.3 Model Behaviour and Failure Mechanisms

**Geometry and optics.** For paper fragments, candidate matches can be constrained by orientation, boundary shape and continuity of ink across an edge. A local match can look convincing but conflict with the rest of the page. The published strip-reconstruction method uses learned compatibility scores and global layout optimization to address that problem. Missing or obscured print leaves room for competing reconstructions.[^4]

**Kinematics and friction.** Writing involves a sequence of strokes, changes in direction and lifts. Friction and contact between the pen and paper produce vibrations. In Pentelligence, sound helped distinguish contact events and motion helped describe the stroke. When only the hand is filmed, the visible wrist or pen barrel is an indirect measure of the hidden tip, so several strokes can produce similar footage.[^6][^10]

**Rigid-body dynamics and acoustics.** A die translates and rotates under gravity. Collisions change its linear and angular momentum. Friction and inelastic impacts affect how much it slides, rebounds and spins before stopping. The microphone measures changing air pressure generated by the vibrating die, cup and surface. An impact can mark *when* contact occurred while leaving *which face* ended up on top ambiguous. Reliable prediction would require enough information about the motion and contacts to distinguish outcomes, or a statistical relationship that holds on fresh trials.[^8][^12]

### 7.4 Potential Consequences

A believable reconstruction and a faithful reconstruction can look alike. In document and handwriting work, uncertain regions need a visible distinction between source-supported material and inferred content. For device privacy, recording policies should consider what a recording could reveal about the person operating the device.[^3][^4][^5][^6]

## 08. Case Studies

| Case | Evidence available to the model | What would establish success? |
| --- | --- | --- |
| Shredded paper | Photographs preserve bits of printed strokes and their positions within each scrap.[^4][^7] | Match the proposed joins and recovered characters against the original pages. |
| Die under a cup | Impacts are audible. The resting face is hidden until the reveal.[^8][^9] | Predict one face before each reveal and beat chance across independent rolls. |
| Phone gesture | The recording shows a person entering a credential with the screen concealed.[^5] | Distinguish a correct candidate in several guesses from an observed successful unlock. |
| Handwriting | The recording retains movement and writing sounds while the page is concealed.[^5][^14] | Transcribe unfamiliar text and count substitutions, omissions and insertions against the original. |

### Case Study 1 — Reassembling cross-cut paper

![A pile of shredded paper](https://br-jolly-thunder-bd93iwwh.storage.c-8.us-east-2.aws.neon.tech/ledger-media/960px-Shredded_Paper_-49818912403-.jpg)

*Cover photograph by Ajay Suresh, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The shredded paper illustrates the material a reconstruction starts with. The demonstration used its own arranged fragments.*[^17]

Thijs Simonian reported reconstructing four cross-cut documents from images of fragments and described roughly 20 minutes of processing. TechRadar reports that a person first spread the fragments out and photographed them. The result was a digital reconstruction based on surviving pieces. The public account provides no independent fragment-placement or character-level audit. Earlier strip-shred research makes learned edge compatibility a plausible analogue, while Astra’s specific method remains unverified.[^4][^5][^7]

### Case Study 2 — Listening to a hidden die roll

![Red six-sided dice with white pips](https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/Dice_(27039425600).jpg/960px-Dice_(27039425600).jpg)

*Illustrative photograph by Peter Linke, Wikimedia Commons, CC0 1.0.*[^13]

Online clips claim Astra can infer the result of a die rolled under a cup. The public coverage reviewed here does not isolate what came from audio, visible movement, prior context or chance. A blind evaluation would withhold the reveal and compare one answer per roll against the one-in-six baseline for a fair six-sided die. It should report all trials and compare audio-only, silent video and combined recordings. A system using an external simulation should be evaluated separately from an unaided model response.[^8][^9]

### What a lucky guess looks like

Suppose someone always calls “six” before the cup is lifted. On one fair roll the chance of a match is 16.7%. Across four independent rolls the chance of **at least one** match reaches 51.8%. Every individual call still has the same one-in-six odds. A clip selected from several attempts can therefore look impressive even when the caller learned nothing from the rattle.[^19]

```mermaid
xychart-beta
    title "How likely is one lucky call as the rolls add up?"
    x-axis ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]
    y-axis "Percent" 0 --> 100
    line [16.7, 30.6, 42.1, 51.8, 59.8, 66.5, 72.1, 76.7, 80.6, 83.8, 86.5, 88.8]
```

*Horizontal axis: independent rolls. Vertical axis: probability (%) of at least one correct blind guess. One guess per fair six-sided roll.*

The curve uses 1 − (5/6)ⁿ, where *n* is the number of rolls. It describes a calculated baseline. The public demo reports too little trial data to plot an observed Astra curve alongside it.[^9][^19]

### Case Study 3 — Phone passcode inference from hand movement

Axios reports that the benchmarking company Intelligence identified four of five PINs within ten guesses using footage in which the phone screens were concealed. This was a small reported credential-inference demonstration. It did not establish a general success rate or demonstrate that a locked device accepted any of those guesses. Its practical lesson is that concealing the screen addresses only part of what a camera can capture during credential entry.[^5]

### Case Study 4 — Reading handwriting from movement and sound

![A hand holding a pen to write](https://br-jolly-thunder-bd93iwwh.storage.c-8.us-east-2.aws.neon.tech/ledger-media/960px-Pen-writing.jpg)

*Watch the point where the nib meets the page. A pen can move through the air between strokes, so movement alone leaves a question about which parts of its path deposited ink. Illustrative photograph by Hussein Afzal, CC0 1.0.*[^6][^18]

TechRadar reports a demonstration in which the page and pen tip were outside the frame and Astra produced the phrase “Hello World.” Axios also describes a demo involving hand motion and the sound of writing. An everyday phrase gives the model a strong linguistic prior. Tests with newly assigned phrases and unfamiliar writers could establish how often the model recovers individual characters, including capitalization. The earlier Pentelligence study supports the idea that audio and motion carry complementary cues under its instrumented setup.[^5][^6][^14]

### What did a sensor comparison find?

In the Pentelligence experiment, researchers fitted sensors to the pen itself and asked classifiers to identify handwritten digits. In Figure 7, sound alone yielded 58.1% accuracy. Motion plus a contact signal reached 79.2%. Feeding all three signals into the same majority-vote classifier yielded 60.6%. The design of the classifier mattered. The researchers also investigated using sound to reconsider particular motion-based predictions, including confusion between a zero and a six.[^6]

```mermaid
xychart-beta
    title "Which pen sensors helped identify a handwritten digit?"
    x-axis ["Sound", "Motion and contact", "Sound plus motion and contact"]
    y-axis "Percent" 0 --> 100
    bar [58.1, 79.2, 60.6]
```

*Figure 7, same majority-vote evaluation across sensor configurations. Contact indicates when the tip touched the surface. Each bar is digit recognition accuracy.*

This experiment explains why contact sound is worth studying. Its instrumented pen measured the tip directly. Translating that result to a camera observing a wrist would require a separate evaluation.[^6][^14]

## 09. Risk Assessment

The impact column describes possible consequences if the inference is used or relied on. The demonstrations provide too little evidence to estimate real-world frequency.

| Risk | Likelihood | Potential impact | Evidence |
|---|---|---|---|
| Sensitive material reconstructed from photographed fragments | Unmeasured outside reported setups | High when documents contain personal or confidential data | One reported Astra demo and prior strip-shred research[^4][^7] |
| Credentials inferred from recordings | Unmeasured outside the small reported test | High if an inferred credential is usable | Five reported clips[^5] |
| Incorrect text attributed to a writer | Unmeasured across writers and settings | Context-dependent, especially in investigations | Public demos and related instrumented research[^5][^6][^14] |
| Chance results interpreted as reproducible die prediction | Unmeasured | Misleading performance claims | Clip-level reports and a simple chance baseline[^8][^9] |

## 10. Proposed Safety Framework

1. **Define why the recording is needed.** Include indirect exposure, such as visible credential entry and off-screen audio, in the review.
2. **Minimize collection.** Limit capture to necessary regions and times, disable unused audio capture, and restrict access and retention.
3. **Validate benign reconstructions.** Compare them with source material, record uncertain regions and require human review before using inferred text in consequential work.
4. **Document results.** Keep records of evaluation conditions, denominators, misses and changes to the model or application. These steps apply NIST’s risk management functions to recorded media.[^15]

## 11. Regulatory Landscape

Where the EU General Data Protection Regulation applies, Article 5 addresses purpose limitation and data minimisation, Article 25 addresses data protection by design and default, and Article 32 addresses security appropriate to risk. Organizations using recordings should consider those obligations when deciding what to capture and who can access it. NIST’s AI Risk Management Framework is voluntary guidance for organizing risk work around governance, mapping, measurement and management.[^15][^16]

## 12. Key Findings

- OpenAI documents native audio and temporal video processing. Its published descriptions leave task-specific implementation details unresolved.[^1][^2][^3]
- The paper case concerns physical evidence still visible in fragment images. The handwriting and phone cases concern clues that remain visible or audible while the target itself is concealed.[^5][^7][^14]
- The hidden-die claim needs repeated, blinded trials to establish performance above chance and identify any contribution from sound.[^8][^9]

## 13. Recommendations

### Technical Recommendations

Preserve provenance in digital reconstructions. Mark inferred text and placements, and report character-level or fragment-level error when ground truth exists.

### Organisational Recommendations

Review camera and microphone capture around credential entry, confidential writing and document disposal. Use the organization’s retention and access controls for recordings that may contain indirect disclosures.

### Policy Recommendations

Ask teams making performance claims to publish evaluation conditions, comparison baselines and the denominator behind every reported success rate.

## 14. Research Limitations

This report did not independently replicate the demonstrations or inspect their raw recordings, complete trial logs or model traces. The public reports cover different setups and cannot be pooled into one accuracy estimate. Prior studies explain plausible techniques and physical constraints. They cannot establish the implementation Astra used in a specific run.

## 15. Conclusion

Astra’s documented advance is the ability to use how events sound and unfold over time as evidence. The same principle explains the interest in paper fragments, hidden handwriting and visible gestures, while the die roll illustrates its limits. Every reconstruction depends on what the sensors captured, what other explanations fit the evidence, and whether a controlled test can distinguish a reliable inference from a plausible guess.[^1][^4][^5][^6][^8][^12]

## 16. References

[^1]: OpenAI, “Introducing GPT‑6.3 Astra.” https://openai.com/index/introducing-gpt-6-3-astra/
[^2]: OpenAI, “Using GPT‑6.3,” API documentation. https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra
[^3]: OpenAI, “GPT‑6.3 Astra System Card,” native audio and video safety evaluation. https://deploymentsafety.openai.com/gpt-6-3-astra/actor-level-enforcement
[^4]: Paixão et al., “Fast(er) Reconstruction of Shredded Text Documents via Self-Supervised Deep Asymmetric Metric Learning,” CVPR 2020. https://arxiv.org/abs/2003.10063
[^5]: Axios, reporting on Astra’s shredded-paper, handwriting and phone-passcode demonstrations, 17 December 2026. https://www.axios.com/2026/12/17/gpt-astra-lip-reading-shredded-documents-privacy
[^6]: Schrapel, Stadler and Rohs, “Pentelligence: Combining Pen Tip Motion and Writing Sounds for Handwritten Digit Recognition,” CHI 2018. https://www2.hci.uni-hannover.de/papers/Schrapel2018CHIPentelligence.pdf
[^7]: TechRadar, reporting on Thijs Simonian’s cross-cut paper demonstration. https://www.techradar.com/ai-platforms-assistants/chatgpt/think-your-paper-shredder-keeps-your-personal-information-safe-gpt-6-3-astra-reconstructed-4-shredded-documents-from-a-pile-of-paper-fragments-in-just-20-minutes
[^8]: Kapitaniak et al., “The Dynamics of the Dice Throw,” open author-paper mirror. https://www.catalysthouse.net/wp-content/uploads/2015/03/dice-physics.pdf
[^9]: FlowSynt, review of online dice-under-the-cup claims and their evidentiary limits, 18 December 2026. https://news.flowsynt.com/gpt-6-3-astra-community-projects-part-3-2026-12-18/
[^10]: KAIST researchers, camera-based extraction of handwriting trajectories, ICFHR 2008. https://ailab.kaist.ac.kr/papers/pdfs/SLKK2008.pdf
[^11]: OpenAI API changelog, 11 December 2026 release entry. https://developers.openai.com/api/docs/changelog
[^12]: OpenStax, “Acoustic Cues and Signals,” on sound pressure and microphone measurements. https://openstax.org/books/introduction-to-behavioral-neuroscience/pages/7-1-acoustic-cues-and-signals
[^13]: Peter Linke, “Dice,” Wikimedia Commons. CC0 1.0 Universal Public Domain Dedication. https://commons.wikimedia.org/wiki/File:Dice_(27039425600).jpg
[^14]: TechRadar, reporting on Astra’s movement-based transcription and privacy risks. https://www.techradar.com/ai-platforms-assistants/openais-new-gpt-6-3-astra-can-guess-your-phone-pin-just-by-watching-you-type-and-its-becoming-a-privacy-nightmare
[^15]: NIST, “AI Risk Management Framework Core.” https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
[^16]: European Union, Regulation (EU) 2016/679, Articles 5, 25 and 32. https://eur-lex.europa.eu/eli/reg/2016/679

## 17. Appendix

- **Ground truth** means an independently recorded answer, such as the words actually written or the die face revealed after the response.
- **Occlusion** occurs when a surface or object blocks the camera’s view of part of the scene.
- **Modality ablation** measures how results change when a channel, such as audio, is withheld.
- **Linguistic prior** means an expectation about likely words or phrases that can influence interpretation when evidence is incomplete.

---

**Author:** Sumit Rai

[^17]: Ajay Suresh, “Shredded Paper,” Wikimedia Commons. CC BY 2.0. https://commons.wikimedia.org/wiki/File:Shredded_Paper_(49818912403).jpg
[^18]: Hussein Afzal, “Pen-writing,” Wikimedia Commons. CC0 1.0. https://commons.wikimedia.org/wiki/File:Pen-writing.jpg
[^19]: David Morin, Probability, chapter 2, complement rule for independent die rolls. https://davidmorin.physics.fas.harvard.edu/files/2023/11/chap2p.pdf
[^20]: Tetra Educação, comparison of the two models on OpenAI’s LVBench chart. https://tetraeducacao.com.br/blog/gpt-6-3-astra-video-nativo
