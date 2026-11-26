# Third-party notices

Figure Cabinet's own code, and the sample drawings in `samples/`, are under the MIT License (see [LICENSE](LICENSE)).

The files in `vendor/` are the work of others. They are kept with the page so that it needs no outside server, and each stays under its own licence:

| Part | Files | Licence |
| --- | --- | --- |
| ONNX Runtime Web 1.17.3 | `vendor/runtime/ort.wasm.min.js`, `vendor/runtime/ort-wasm-simd.wasm` | MIT |
| U²-Net-P model | `vendor/model/u2netp.onnx.txt` | Apache License 2.0 |
| Bricolage Grotesque | `vendor/fonts/bricolage-grotesque-latin.woff2` | SIL Open Font License 1.1 |
| IBM Plex Sans, IBM Plex Mono | `vendor/fonts/ibm-plex-sans-latin.woff2`, `vendor/fonts/ibm-plex-mono-400-latin.woff2`, `vendor/fonts/ibm-plex-mono-500-latin.woff2` | SIL Open Font License 1.1 |

Nothing else is bundled, and the page loads nothing from other servers.

## ONNX Runtime Web

Runs the cutout model in the browser. From <https://github.com/microsoft/onnxruntime>, as published in the npm package `onnxruntime-web` 1.17.3. The two files are unchanged.

MIT License

Copyright (c) Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## U²-Net-P model

Tells a figure from its background. The small version of U²-Net, by Xuebin Qin, Zichen Zhang, Chenyang Huang, Masood Dehghan, Osmar R. Zaiane and Martin Jagersand ("U²-Net: Going Deeper with Nested U-Structure for Salient Object Detection", Pattern Recognition, 2020), from <https://github.com/xuebinqin/U-2-Net>, under the Apache License 2.0.

The file here is the ONNX conversion of that model published by the rembg project (<https://github.com/danielgatis/rembg>, MIT License, Copyright (c) 2020 Daniel Gatis). Its contents are unchanged. It is stored as base64 text (`u2netp.onnx.txt`) so that it can be published where only text files are allowed, and the page decodes it before use.

The Apache License 2.0 can be read at <https://www.apache.org/licenses/LICENSE-2.0>.

## Fonts

The Latin letters of the page's three typefaces, as served by Google Fonts. The files are unchanged. Chinese and Japanese text uses the fonts of the device.

- **Bricolage Grotesque**: Copyright 2022 The Bricolage Grotesque Project Authors (<https://github.com/ateliertriay/bricolage>).
- **IBM Plex Sans** and **IBM Plex Mono**: Copyright © 2017 IBM Corp. with Reserved Font Name "Plex" (<https://github.com/IBM/plex>).

Both are licensed under the SIL Open Font License, Version 1.1, which can be read at <https://openfontlicense.org/open-font-license-official-text/>.
