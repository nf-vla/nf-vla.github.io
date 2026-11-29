// Shared MathML for the equations embedded in the architecture figure.
export const trainingObjective = `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" aria-label="Loss equals one over H times d a, times the expectation over data and noise of one half the squared Frobenius norm of Z plus the sum over blocks, tokens and action dimensions of log s.">
            <mrow>
              <mi mathvariant="normal" class="loss-symbol">ℒ</mi><mo>=</mo>
              <mfrac><mn>1</mn><mrow><mi>H</mi><msub><mi>d</mi><mi>a</mi></msub></mrow></mfrac>
              <mspace width="0.25em"></mspace>
              <msub><mi>𝔼</mi><mrow><mi>𝒟</mi><mo>,</mo><mi>ϵ</mi></mrow></msub>
              <mrow>
                <mo fence="true" stretchy="true">[</mo>
                <mfrac><mn>1</mn><mn>2</mn></mfrac>
                <mspace width="0.1em"></mspace>
                <msubsup><mrow><mo>‖</mo><mi>Z</mi><mo>‖</mo></mrow><mi>F</mi><mn>2</mn></msubsup>
                <mo>+</mo>
                <munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mn>1</mn></mrow><mi>K</mi></munderover>
                <munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>H</mi></munderover>
                <munderover><mo>∑</mo><mrow><mi>j</mi><mo>=</mo><mn>1</mn></mrow><msub><mi>d</mi><mi>a</mi></msub></munderover>
                <mi mathvariant="normal">log</mi><mo>&#x2061;</mo><mspace width="0.17em"></mspace>
                <msubsup><mi>s</mi><mrow><mi>i</mi><mo>,</mo><mi>j</mi></mrow><mrow><mo stretchy="false">(</mo><mi>k</mi><mo stretchy="false">)</mo></mrow></msubsup>
                <mo fence="true" stretchy="true">]</mo>
              </mrow>
            </mrow>
          </math>`;

export const tweedieDenoising = `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" aria-label="X hat equals X tilde plus sigma squared times the gradient with respect to X tilde of log q theta of X tilde given C.">
            <mrow>
              <msub><mover><mi>X</mi><mo stretchy="false">^</mo></mover><mi>t</mi></msub>
              <mo>=</mo>
              <msub><mover><mi>X</mi><mo stretchy="false">~</mo></mover><mi>t</mi></msub>
              <mo>+</mo>
              <msup><mi>σ</mi><mn>2</mn></msup>
              <mspace width="0.15em"></mspace>
              <msub><mo>∇</mo><msub><mover><mi>X</mi><mo stretchy="false">~</mo></mover><mi>t</mi></msub></msub>
              <mi mathvariant="normal">log</mi><mo>&#x2061;</mo><mspace width="0.17em"></mspace>
              <msub><mi>q</mi><mi>θ</mi></msub>
              <mrow><mo stretchy="false">(</mo><msub><mover><mi>X</mi><mo stretchy="false">~</mo></mover><mi>t</mi></msub><mo>∣</mo><msub><mi>C</mi><mi>t</mi></msub><mo stretchy="false">)</mo></mrow>
            </mrow>
          </math>`;

