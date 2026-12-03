# 참고문헌

알아챔의 문제 정의와 대체 행동 추천 규칙은 아래 자료에 근거한다. 단, 앱의 "느낌 → 방법" 매핑은 이 이론들을 앱에 맞게 **응용한 설계**이며, 개별 방법의 효과가 앱 형태로 입증된 것은 아니다.

## 유병률·문제 정의

1. Houghton, D. C., et al. (2018). *Body-focused repetitive behaviors: More prevalent than once thought?* Psychiatry Research. 대학생 4,335명 대상. 59.55%가 경미한 수준의 BFRB를 경험했고 12.27%는 임상적으로 의미 있는 수준이었으며, 고통을 느끼면서도 도움을 구한 사람은 드물었다. <https://pubmed.ncbi.nlm.nih.gov/30300869/>

## 치료 근거 (습관 반전 훈련 · ComB)

2. Evaluating the efficacy of habit reversal: comparison with a placebo control (손톱 물어뜯기 HRT 위약 대조 연구). <https://www.psychiatrist.com/wp-content/uploads/2021/02/13378_evaluating-efficacy-habit-reversal-comparison-placebo.pdf>
3. Twohig et al. (2001). *Evaluating the duration of the competing response in habit reversal: a parametric analysis.* Journal of Applied Behavior Analysis. doi:10.1901/jaba.2001.34-517 — 경쟁 반응 지속 시간(약 1분)이 효과적이라는 근거로 실험 시간(10~60초) 설계에 참고했다.
4. IOCDF. *Evidence Based Therapeutic Treatment for BFRBs* (2024). ComB 모델(감각·인지·정서·운동·장소)과 평가 → 전략 선택 → 효과 평가 순서. <https://iocdf.org/blog/2024/03/07/evidence-based-therapeutic-treatment-for-bfrbs/>
5. IOCDF. *Elegant Simplicity of BFRB Treatment.* 감각 개입 예시(립밤, 피젯 장난감 등). <https://iocdf.org/wp-content/uploads/2023/07/Elegant-Simplicity-of-BFRB-Treatment.pdf>
6. ADAA. *Tackling Picking and Pulling from all Angles – the ComB Model for BFRBs.* <https://adaa.org/learn-from-us/from-the-experts/blog-posts/professional/tackling-picking-and-pulling-all-angles-comb>

## 자가관리 연구

7. *A Head-to-Head Comparison of Three Self-Help Techniques to Reduce Body-Focused Repetitive Behaviors* (113명, 4주). 방식에 따라 효과 차이와 낮은 완료율이 보고되었다. <https://pmc.ncbi.nlm.nih.gov/articles/PMC9158250/>
8. 습관 대체 기반 자가관리 중재 무작위 시험 (2023). 특히 손톱 물어뜯기에서 잠정적 효과, 외부 평가·추적 자료 부족이 한계. <https://pubmed.ncbi.nlm.nih.gov/37466986/>
9. Internet-based Self-Help for Skin Picking: What Does the Research Say? <https://www.skinpick.com/internet-self-help-skin-picking-research>

## 앱 코드에서 이론이 쓰이는 위치

`src/logic.js` 의 `WHY` 객체가 대체 행동별 이론(HRT 경쟁 반응·이완 훈련, ComB 감각·정서 영역)을 담고 있고, 앱의 "왜 이 방법인가요?" 버튼이 이를 보여준다. 모든 방법에 근거가 정의되어 있는지는 `tests/logic.test.js` 가 확인한다.
