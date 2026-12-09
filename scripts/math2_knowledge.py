#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""High-yield Math II formula flashcards (71 cards), concept discrimination cards (36 cards), & chapter mastery guides."""

MATH2_FORMULAS = [
    # c1: 函数极限连续 (6)
    {
        "id": "f_c1_1", "chapterId": "c1", "cardType": "formula", "title": "常用等价无穷小 ($x \\to 0$)",
        "prompt": "写出 $x \\to 0$ 时的核心等价无穷小（含三角差与幂指数型）。",
        "answer": (
            "$\\sin x \\sim x,\\quad \\tan x \\sim x,\\quad \\arcsin x \\sim x,\\quad \\arctan x \\sim x$\n"
            "$\\ln(1+x) \\sim x,\\quad e^x - 1 \\sim x,\\quad a^x - 1 \\sim x\\ln a$\n"
            "$1 - \\cos x \\sim \\frac{1}{2}x^2,\\quad (1+x)^\\alpha - 1 \\sim \\alpha x$\n"
            "$x - \\sin x \\sim \\frac{1}{6}x^3,\\quad \\tan x - x \\sim \\frac{1}{3}x^3,\\quad \\tan x - \\sin x \\sim \\frac{1}{2}x^3$"
        ),
        "condition": "仅限**乘除因子**直接替换；加减法 $A - B$ 必须满足相消后同阶且系数之和不为 $0$。",
        "pitfall": "在加减中乱用一阶等价导致误抵消为 $0$（例如 $x - \\sin x$ 不能换成 $x - x = 0$）。",
    },
    {
        "id": "f_c1_2", "chapterId": "c1", "cardType": "formula", "title": "8 个必背麦克劳林展开",
        "prompt": "默写 $e^x,\\ \\sin x,\\ \\cos x,\\ \\ln(1+x),\\ \\frac{1}{1-x},\\ \\arctan x,\\ \\tan x,\\ (1+x)^\\alpha$ 展开到 $x^3$（或 $x^4$）。",
        "answer": (
            "$e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + o(x^3)$\n"
            "$\\sin x = x - \\frac{x^3}{3!} + o(x^3),\\quad \\cos x = 1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} + o(x^4)$\n"
            "$\\ln(1+x) = x - \\frac{x^2}{2} + \\frac{x^3}{3} + o(x^3),\\quad \\frac{1}{1-x} = 1 + x + x^2 + x^3 + o(x^3)$\n"
            "$\\arctan x = x - \\frac{x^3}{3} + o(x^3),\\quad \\tan x = x + \\frac{x^3}{3} + o(x^3)$\n"
            "$(1+x)^\\alpha = 1 + \\alpha x + \\frac{\\alpha(\\alpha-1)}{2!}x^2 + o(x^2)$"
        ),
        "condition": "复合内层 $u(x) \\to 0$ 整体代入，按“上下同阶”原则保留最低有效阶。",
        "pitfall": "$\\ln(1+x)$ 分母是 $2, 3$ 不是 $2!, 3!$；$\\sin x$ 与 $\\arctan x$ 交替正负号别漏。",
    },
    {
        "id": "f_c1_3", "chapterId": "c1", "cardType": "formula", "title": "$1^\\infty$ 型极限秒杀公式",
        "prompt": "当 $u(x) \\to 1,\\ v(x) \\to \\infty$ 时，写出 $\\lim [u(x)]^{v(x)}$ 的改写公式。",
        "answer": "$$\\lim [u(x)]^{v(x)} = \\exp\\Big(\\lim [u(x)-1]\\cdot v(x)\\Big)$$",
        "condition": "必须严格验证底数极限 $\\lim u(x) = 1$ 且指数 $\\lim v(x) = \\infty$（$0^\\infty,\\ \\infty^0$ 不可直接套）。",
        "pitfall": "底数极限不是 $1$（如趋于 $2$ 或 $e$）却直接套公式，导致结果全错。",
    },
    {
        "id": "f_c1_4", "chapterId": "c1", "cardType": "formula", "title": "数列极限存在两大准则",
        "prompt": "夹逼准则与单调有界准则的使用场景与解题固定步骤是什么？",
        "answer": (
            "1) **夹逼准则**：$n$ 项和/积且无法提公因式，$a_n \\le x_n \\le b_n$ 且 $\\lim a_n = \\lim b_n = A \\Rightarrow \\lim x_n = A$。\n"
            "2) **单调有界**：递推式 $x_{n+1}=f(x_n)$，先设极限 $A$ 解 $A=f(A)$，再证单调性（作差/作商/$f'(x)>0$）与有界性。"
        ),
        "condition": "先定性证存在性再取极限；不能未证极限存在就直接对递推式两边取极限。",
        "pitfall": "单调增必须证“有上界”，单调减必须证“有下界”，方向别搞反。",
    },
    {
        "id": "f_c1_5", "chapterId": "c1", "cardType": "formula", "title": "间断点分类与判断步骤",
        "prompt": "第一类间断点与第二类间断点如何仅凭左右极限快速判定？",
        "answer": (
            "1) **第一类（左右极限均存在）**：可去间断 $f(x_0^-)=f(x_0^+) \\ne f(x_0)$（或无定义）；跳跃间断 $f(x_0^-) \\ne f(x_0^+)$。\n"
            "2) **第二类（至少一侧不存在）**：无穷间断（极限为 $\\infty$）、振荡间断（如 $\\sin \\frac{1}{x}$）。"
        ),
        "condition": "找间断点 = 找无定义点 + 分段分界点，逐点算出 $\\lim_{x\\to x_0^-}$ 与 $\\lim_{x\\to x_0^+}$。",
        "pitfall": "$f(x)=\\frac{1}{1+e^{1/x}}$ 在 $x=0$ 处左极限为 $1$、右极限为 $0$，属于**跳跃间断点**（第一类），不是无穷间断！",
    },
    {
        "id": "f_c1_6", "chapterId": "c1", "cardType": "formula", "title": "三类渐近线求法与互斥规则",
        "prompt": "铅直、水平、斜渐近线如何按顺序求解？同一方向水平与斜渐近线能共存吗？",
        "answer": (
            "1) **铅直**：无定义点或开端点 $x_0$ 满足 $\\lim_{x\\to x_0^\\pm} f(x) = \\infty \\Rightarrow x=x_0$。\n"
            "2) **水平**：$\\lim_{x\\to \\pm\\infty} f(x) = C \\Rightarrow y=C$。\n"
            "3) **斜**：若该方向无水平渐近线，求 $k = \\lim \\frac{f(x)}{x}\\ (k\\ne 0)$，$b = \\lim [f(x)-kx] \\Rightarrow y=kx+b$。"
        ),
        "condition": "$x \\to +\\infty$ 和 $x \\to -\\infty$ 必须**分开求**；同一方向水平与斜渐近线互斥。",
        "pitfall": "$x \\to -\\infty$ 时 $\\sqrt{x^2} = -x$，忘加负号会漏掉一条斜渐近线。",
    },

    # c2: 导数与微分 (5)
    {
        "id": "f_c2_1", "chapterId": "c2", "cardType": "formula", "title": "导数定义与一动一静原则",
        "prompt": "$f(x)$ 在 $x_0$ 可导的充要条件是什么？极限变形 $\\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0-h)}{2h}$ 需要注意什么？",
        "answer": (
            "$f'(x_0)$ 存在 $\\iff f'_-(x_0) = f'_+(x_0)$（且均有限）。\n"
            "一般变形：$\\lim_{\\square\\to 0} \\frac{f(x_0+\\square)-f(x_0)}{\\square} = f'(x_0)$。"
        ),
        "condition": "必须满足“**一动一静**”（其中一点必为定点 $x_0$），且 $\\square$ 能从正负两侧趋近 $0$。",
        "pitfall": "双动点极限 $\\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0-h)}{2h}$ 存在不能反推 $f'(x_0)$ 存在（反例：$f(x)=|x|$ 在 $0$ 处）。",
    },
    {
        "id": "f_c2_2", "chapterId": "c2", "cardType": "formula", "title": "反函数一阶与二阶求导公式",
        "prompt": "若 $y=f(x)$ 与 $x=\\varphi(y)$ 互为反函数，写出 $\\frac{dx}{dy}$ 与 $\\frac{d^2x}{dy^2}$ 的表达式。",
        "answer": (
            "$\\frac{dx}{dy} = \\frac{1}{f'(x)}$\n"
            "$\\frac{d^2x}{dy^2} = \\frac{d}{dx}\\left(\\frac{1}{f'(x)}\\right)\\cdot\\frac{dx}{dy} = -\\frac{f''(x)}{[f'(x)]^3}$"
        ),
        "condition": "要求 $f'(x) \\ne 0$ 且 $f$ 二阶可导；求二阶导必须再乘一次 $\\frac{dx}{dy}$。",
        "pitfall": "直接对 $x$ 求导忘记链式乘 $\\frac{1}{f'(x)}$，导致分母错写成 $[f'(x)]^2$。",
    },
    {
        "id": "f_c2_3", "chapterId": "c2", "cardType": "formula", "title": "参数方程二阶导数公式",
        "prompt": "写出参数方程 $\\begin{cases} x=\\varphi(t) \\\\ y=\\psi(t) \\end{cases}$ 的 $\\frac{dy}{dx}$ 与 $\\frac{d^2y}{dx^2}$。",
        "answer": (
            "$\\frac{dy}{dx} = \\frac{\\psi'(t)}{\\varphi'(t)}$\n"
            "$\\frac{d^2y}{dx^2} = \\frac{d(dy/dx)/dt}{\\varphi'(t)} = \\frac{\\psi''(t)\\varphi'(t) - \\psi'(t)\\varphi''(t)}{[\\varphi'(t)]^3}$"
        ),
        "condition": "要求 $\\varphi'(t) \\ne 0$；注意分母是 $[\\varphi'(t)]^3$。",
        "pitfall": "分子求导后忘记再除以 $\\varphi'(t)$。",
    },
    {
        "id": "f_c2_4", "chapterId": "c2", "cardType": "formula", "title": "莱布尼茨高阶导数公式",
        "prompt": "写出乘积 $(u\\cdot v)^{(n)}$ 的莱布尼茨展开公式及常见 $n$ 阶导结论。",
        "answer": (
            "$(uv)^{(n)} = \\sum_{k=0}^{n} C_n^k\\, u^{(k)} v^{(n-k)}$\n"
            "$(e^{ax})^{(n)} = a^n e^{ax},\\quad (\\sin x)^{(n)} = \\sin\\left(x+\\frac{n\\pi}{2}\\right)$\n"
            "$(\\ln x)^{(n)} = \\frac{(-1)^{n-1}(n-1)!}{x^n}$"
        ),
        "condition": "把低次多项式设为 $u(x)$，高阶导迅速归 $0$，只需算前 $2\\sim 3$ 项。",
        "pitfall": "组合数 $C_n^k$ 漏乘，或 $(\\ln(1+x))^{(n)}$ 指数 $(-1)^{n-1}$ 写反。",
    },
    {
        "id": "f_c2_5", "chapterId": "c2", "cardType": "formula", "title": "连续、可导、可微一元关系",
        "prompt": "一元函数中“连续、可导、可微、有极限”之间的推出与微分定义式是什么？",
        "answer": (
            "**一元函数**：$\\text{可导} \\iff \\text{可微} \\implies \\text{连续} \\implies \\text{有极限}$\n"
            "微分的线性主部：$dy = f'(x_0)\\,dx$，$\\Delta y = f'(x_0)\\Delta x + o(\\Delta x)$"
        ),
        "condition": "连续推不出可导（如 $f(x)=|x|$ 在 $0$ 处连续但不可导）。",
        "pitfall": "把一元“可导 $\\iff$ 可微”套用到二元函数上（多元偏导存在既推不出连续也推不出可微）。",
    },

    # c3: 微分中值定理与导数应用 (6)
    {
        "id": "f_c3_1", "chapterId": "c3", "cardType": "formula", "title": "三大微分中值定理条件对比",
        "prompt": "罗尔、拉格朗日、柯西三大定理的共同前提与各自结论是什么？",
        "answer": (
            "**共同前提**：$[a,b]$ 连续，$(a,b)$ 可导。\n"
            "1) **罗尔**（加 $f(a)=f(b)$）：$\\exists \\xi\\in(a,b)$ 使 $f'(\\xi)=0$。\n"
            "2) **拉格朗日**：$f(b)-f(a) = f'(\\xi)(b-a)$。\n"
            "3) **柯西**（加 $g'(x)\\ne 0$）：$\\frac{f(b)-f(a)}{g(b)-g(a)} = \\frac{f'(\\xi)}{g'(\\xi)}$。"
        ),
        "condition": "证明题写定理前必须先核对 $[a,b]$ 连续与 $(a,b)$ 可导。",
        "pitfall": "柯西定理两个函数取得的是**同一个** $\\xi$；若题目出现 $\\xi, \\eta$ 两个不同点，应拆用两次拉格朗日或分区间使用。",
    },
    {
        "id": "f_c3_2", "chapterId": "c3", "cardType": "formula", "title": "构造辅助函数四大还原法",
        "prompt": "中值等式只含 $f$ 与 $f'$ 时，如何一秒写出罗尔定理辅助函数 $F(x)$？",
        "answer": (
            "1) 观察乘积：$f'(x)g(x)+f(x)g'(x) = [f(x)g(x)]'$\n"
            "2) $f'(x)+kf(x)=0 \\implies F(x) = e^{kx}f(x)$\n"
            "3) $xf'(x)+nf(x)=0 \\implies F(x) = x^n f(x)$\n"
            "4) 通用还原：解微分方程 $y'+p(x)y=0$ 取积分因子 $e^{\\int p(x)dx}$"
        ),
        "condition": "将待证式变形为 $F'(\\xi)=0$ 后，验证端点 $F(a)=F(b)$。",
        "pitfall": "辅助函数构出后忘验证闭区间端点值相等或忘说明连续可导性。",
    },
    {
        "id": "f_c3_3", "chapterId": "c3", "cardType": "formula", "title": "泰勒中值定理（带拉格朗日余项）",
        "prompt": "写出 $f(x)$ 在 $x_0$ 处带拉格朗日余项的一阶与 $n$ 阶泰勒公式。",
        "answer": (
            "$f(x) = f(x_0) + f'(x_0)(x-x_0) + \\frac{f''(\\xi)}{2!}(x-x_0)^2$\n"
            "一般 $n$ 阶余项：$R_n(x) = \\frac{f^{(n+1)}(\\xi)}{(n+1)!}(x-x_0)^{n+1}$（$\\xi$ 在 $x$ 与 $x_0$ 之间）"
        ),
        "condition": "出现二阶/高阶导数条件或中值不等式证明时首选泰勒展开。",
        "pitfall": "展开点选在端点还是中点 $\\frac{a+b}{2}$？选条件最多的点，或在区间中点展开消去一阶导项。",
    },
    {
        "id": "f_c3_4", "chapterId": "c3", "cardType": "formula", "title": "极值第一、第二及高阶充分条件",
        "prompt": "驻点与不可导点成为极值点的第一、第二及高阶判别规律是什么？",
        "answer": (
            "1) **第一充分**：$x_0$ 连续，左 $f'>0$ 右 $f'<0 \\implies$ 极大；左负右正 $\\implies$ 极小。\n"
            "2) **第二充分**：$f'(x_0)=0$ 且 $f''(x_0)\\ne 0$，则 $f''<0$ 极大，$f''>0$ 极小。\n"
            "3) **高阶判别**：首个非零导数 $f^{(n)}(x_0)\\ne 0$，$n$ 为偶数 $\\implies$ 极值，$n$ 为奇数 $\\implies$ 非极值。"
        ),
        "condition": "可疑极值点 = 驻点（$f'=0$）+ 不可导点（如尖点 $|x|$）。",
        "pitfall": "漏查不可导点；或看到 $f''(x_0)=0$ 就直接断定无极值（如 $x^4$ 在 $0$ 处有极小值）。",
    },
    {
        "id": "f_c3_5", "chapterId": "c3", "cardType": "formula", "title": "凹凸性与拐点精确判别",
        "prompt": "凹凸性的 Jensen 定义是什么？判别拐点需要注意哪两件事？",
        "answer": (
            "1) **凹函数定义**：$f\\!\\left(\\frac{x_1+x_2}{2}\\right) \\le \\frac{f(x_1)+f(x_2)}{2}$（对应 $f''\\ge 0$，开口向上）。\n"
            "2) **拐点判定**：可疑点含 $f''=0$ 与 $f''$ 不存在点，且必须检验**左右两侧 $f''(x)$ 变号**。"
        ),
        "condition": "拐点必须是曲线上的坐标点 $(x_0, f(x_0))$，不能只写 $x=x_0$。",
        "pitfall": "只判 $f''(x_0)=0$ 不验左右变号（如 $f(x)=x^4$ 在 $0$ 处 $f''(0)=0$ 但不是拐点）。",
    },
    {
        "id": "f_c3_6", "chapterId": "c3", "cardType": "formula", "title": "方程根个数判别两步套路",
        "prompt": "证明方程 $f(x)=0$ 恰有 $k$ 个实根的标准两步流程是什么？",
        "answer": (
            "1) **存在性（至少几个）**：端点异号用零点定理（或开区间用极限保号性）。\n"
            "2) **唯一性（至多几个）**：利用单调性（$f'>0$ 或 $f'<0$）或反证法 + 罗尔推论说明不能多于 $k$ 个。"
        ),
        "condition": "含参数讨论根个数时，求导找出所有极值点，对比各极值正负号与区间两端极限。",
        "pitfall": "极限趋于 $0$ 或同号时漏讨论导致根个数少算或错算。",
    },

    # c4: 不定积分 (4)
    {
        "id": "f_c4_1", "chapterId": "c4", "cardType": "formula", "title": "易错基本不定积分公式 5 个",
        "prompt": "默写 $\\int\\frac{dx}{a^2+x^2},\\ \\int\\frac{dx}{x^2-a^2},\\ \\int\\frac{dx}{\\sqrt{a^2-x^2}},\\ \\int\\frac{dx}{\\sqrt{x^2\\pm a^2}},\\ \\int\\sec x\\,dx$。",
        "answer": (
            "$\\int\\frac{dx}{a^2+x^2} = \\frac{1}{a}\\arctan\\frac{x}{a} + C$\n"
            "$\\int\\frac{dx}{x^2-a^2} = \\frac{1}{2a}\\ln\\left|\\frac{x-a}{x+a}\\right| + C$\n"
            "$\\int\\frac{dx}{\\sqrt{a^2-x^2}} = \\arcsin\\frac{x}{a} + C,\\quad \\int\\frac{dx}{\\sqrt{x^2\\pm a^2}} = \\ln\\left|x+\\sqrt{x^2\\pm a^2}\\right| + C$\n"
            "$\\int\\sec x\\,dx = \\ln|\\sec x + \\tan x| + C$"
        ),
        "condition": "积分结果最后别忘加任意常数 $+C$（不定积分）。",
        "pitfall": "$\\int\\frac{dx}{a^2+x^2}$ 最常漏掉前面的 $\\frac{1}{a}$！",
    },
    {
        "id": "f_c4_2", "chapterId": "c4", "cardType": "formula", "title": "第二类换元三大根式三角代换",
        "prompt": "遇到 $\\sqrt{a^2-x^2}$、$\\sqrt{a^2+x^2}$、$\\sqrt{x^2-a^2}$ 分别设什么三角代换？",
        "answer": (
            "$\\sqrt{a^2-x^2} \\implies x = a\\sin t$\n"
            "$\\sqrt{a^2+x^2} \\implies x = a\\tan t$\n"
            "$\\sqrt{x^2-a^2} \\implies x = a\\sec t$"
        ),
        "condition": "无理根式且凑不出微分时用三角代换或整体根式代换 $t=\\sqrt{\\cdots}$。",
        "pitfall": "分母 $x$ 次幂很高时（如 $\\int\\frac{dx}{x^5\\sqrt{x^2-1}}$），**倒代换 $x=\\frac{1}{t}$** 比三角代换快得多。",
    },
    {
        "id": "f_c4_3", "chapterId": "c4", "cardType": "formula", "title": "三角有理式万能代换公式",
        "prompt": "令 $t = \\tan\\frac{x}{2}$ 时，$\\sin x$、$\\cos x$、$dx$ 分别等于什么？",
        "answer": (
            "$\\sin x = \\frac{2t}{1+t^2},\\quad \\cos x = \\frac{1-t^2}{1+t^2},\\quad dx = \\frac{2}{1+t^2}\\,dt$"
        ),
        "condition": "主要用于分母含 $a\\sin x + b\\cos x + c$ 且无法凑微分的积分。",
        "pitfall": "能凑 $d(\\sin x)$ 或 $d(\\cos x)$ 时优先凑微分，万能代换是保底方案。",
    },
    {
        "id": "f_c4_4", "chapterId": "c4", "cardType": "formula", "title": "分部积分“反对幂指三”与循环消去",
        "prompt": "分部积分 $\\int u\\,dv = uv - \\int v\\,du$ 中放进 $dv$ 的优先顺序与循环积分做法？",
        "answer": (
            "越靠后越优先放进 $dv$：**反**（反三角）、**对**（$\\ln$）、**幂**（$x^n$）、**三**（$\\sin/\\cos$）、**指**（$e^x$）。\n"
            "循环积分：如 $\\int e^{ax}\\sin bx\\,dx$ 连续分部两次后移项合并解出原积分。"
        ),
        "condition": "$\\ln x$、$\\arcsin x$、$\\arctan x$ 单独出现时，直接令 $dv = dx$。",
        "pitfall": "分段函数求不定积分时，各段常数 $C_1, C_2$ 必须利用分段点连续性合并关系。",
    },

    # c5: 定积分及其应用 (6)
    {
        "id": "f_c5_1", "chapterId": "c5", "cardType": "formula", "title": "变限积分求导终极公式",
        "prompt": "写出 $\\frac{d}{dx}\\int_{\\varphi(x)}^{\\psi(x)} f(t)\\,dt$ 及被积函数含 $x$（如 $\\int_0^x (x-t)f(t)\\,dt$）的处理公式。",
        "answer": (
            "1) $\\left[\\int_{\\varphi(x)}^{\\psi(x)} f(t)\\,dt\\right]' = f(\\psi(x))\\psi'(x) - f(\\varphi(x))\\varphi'(x)$\n"
            "2) 含 $x$ 时先拆项或换元 $u=x-t$ 把 $x$ 移出积分号：$\\left[\\int_0^x (x-t)f(t)\\,dt\\right]' = \\int_0^x f(t)\\,dt$"
        ),
        "condition": "要求 $f$ 连续；被积函数只要含求导变量 $x$，绝不可直接套上限替换。",
        "pitfall": "$\\int_0^x (x-t)f(t)\\,dt$ 必须先拆成 $x\\int_0^x f(t)\\,dt - \\int_0^x t f(t)\\,dt$ 再按乘法求导。",
    },
    {
        "id": "f_c5_2", "chapterId": "c5", "cardType": "formula", "title": "定积分对称性与区间再现公式",
        "prompt": "写出对称区间奇偶性、区间再现公式以及 $\\int_0^\\pi x f(\\sin x)\\,dx$ 秒杀结论。",
        "answer": (
            "1) $[-a,a]$ 上奇函数积分为 $0$，偶函数为 $2\\int_0^a f(x)\\,dx$。\n"
            "2) **区间再现**：$\\int_a^b f(x)\\,dx = \\int_a^b f(a+b-x)\\,dx$\n"
            "3) **经典特例**：$\\int_0^\\pi x f(\\sin x)\\,dx = \\frac{\\pi}{2}\\int_0^\\pi f(\\sin x)\\,dx$"
        ),
        "condition": "见到被积函数形如 $x f(\\sin x)$ 或 $\\frac{f(x)}{f(x)+f(a+b-x)}$ 立刻用区间再现并相加。",
        "pitfall": "区间不关于原点对称时，先平移换元或用 $a+b-x$ 再看奇偶对称。",
    },
    {
        "id": "f_c5_3", "chapterId": "c5", "cardType": "formula", "title": "华里士 (Wallis) 点火公式",
        "prompt": "写出 $I_n = \\int_0^{\\pi/2} \\sin^n x\\,dx = \\int_0^{\\pi/2} \\cos^n x\\,dx$ 的计算公式。",
        "answer": (
            "$n$ 为奇数：$I_n = \\frac{n-1}{n}\\cdot\\frac{n-3}{n-2}\\cdots\\frac{2}{3}\\cdot 1$\n"
            "$n$ 为偶数：$I_n = \\frac{n-1}{n}\\cdot\\frac{n-3}{n-2}\\cdots\\frac{1}{2}\\cdot\\frac{\\pi}{2}$"
        ),
        "condition": "积分限必须是 $[0,\\frac{\\pi}{2}]$；若为 $[0,\\pi]$ 对 $\\sin^n x$ 乘以 $2$（对 $\\cos^n x$ 奇次为 $0$、偶次乘 $2$）。",
        "pitfall": "偶数次忘乘末尾的 $\\frac{\\pi}{2}$，或把 $[0,\\pi]$ 直接套用 $[0,\\frac{\\pi}{2}]$。",
    },
    {
        "id": "f_c5_4", "chapterId": "c5", "cardType": "formula", "title": "反常积分 $p$ 审敛结论（无穷限 & 瑕积分）",
        "prompt": "写出无穷限积分与瑕积分在幂函数 $\\frac{1}{x^p}$ 下的收敛条件口诀。",
        "answer": (
            "1) **无穷限** $\\int_a^{+\\infty} \\frac{dx}{x^p}\\ (a>0)$：$p > 1$ 收敛，$p \\le 1$ 发散（大收敛小发散）。\n"
            "2) **瑕积分** $\\int_a^b \\frac{dx}{(x-a)^p}$：$p < 1$ 收敛，$p \\ge 1$ 发散（小收敛大发散）。"
        ),
        "condition": "积分同时包含瑕点 $0$ 和 $+\\infty$（如 $\\int_0^{+\\infty}$）必须拆成 $\\int_0^1 + \\int_1^{+\\infty}$，**两者均收敛**才收敛。",
        "pitfall": "把两个边界反过来的 $p>1$ 和 $p<1$ 记混。",
    },
    {
        "id": "f_c5_5", "chapterId": "c5", "cardType": "formula", "title": "定积分定义求极限",
        "prompt": "和式极限 $\\lim_{n\\to\\infty}\\frac{1}{n}\\sum_{k=1}^{n} f\\!\\left(\\frac{k}{n}\\right)$ 如何转化为定积分？",
        "answer": (
            "$$\\lim_{n\\to\\infty}\\frac{1}{n}\\sum_{k=1}^{n} f\\!\\left(\\frac{k}{n}\\right) = \\int_0^1 f(x)\\,dx$$\n"
            "一般地：$\\lim_{n\\to\\infty}\\frac{1}{n}\\sum_{k=1}^{mn} f\\!\\left(\\frac{k}{n}\\right) = \\int_0^m f(x)\\,dx$"
        ),
        "condition": "先提 $\\frac{1}{n}$ 对应 $dx$，剩余部分全部凑成 $\\frac{k}{n}$ 的函数对应 $x$。",
        "pitfall": "求和上限是 $2n$ 却仍习惯性写成 $\\int_0^1$（正确积分上限是 $2$）。",
    },
    {
        "id": "f_c5_6", "chapterId": "c5", "cardType": "formula", "title": "平面面积与旋转体体积（含偏轴）",
        "prompt": "写出极坐标面积、绕 $x/y$ 轴旋转体体积以及绕斜线旋转体微元通用公式。",
        "answer": (
            "1) **极坐标面积**：$S = \\frac{1}{2}\\int_\\alpha^\\beta r^2(\\theta)\\,d\\theta$\n"
            "2) **绕 $x$ 轴体积**：$V_x = \\pi\\int_a^b y^2\\,dx$；**绕 $y$ 轴柱壳法**：$V_y = 2\\pi\\int_a^b x|y|\\,dx$\n"
            "3) **绕任意直线（含斜线 $ax+by+c=0$）**：$V = 2\\pi\\iint_D \\frac{|ax+by+c|}{\\sqrt{a^2+b^2}}\\,dxdy$"
        ),
        "condition": "柱壳法要求区域在 $x\\ge 0$ 且绕 $y$ 轴旋转；斜线旋转用二重积分距离微元法最稳。",
        "pitfall": "极坐标面积公式漏掉前面的 $\\frac{1}{2}$。",
    },

    # c6: 多元函数微分学 (5)
    {
        "id": "f_c6_1", "chapterId": "c6", "cardType": "formula", "title": "二元函数五大概念逻辑关系",
        "prompt": "二元函数在一点处“偏导连续、可微、偏导存在、连续、极限存在”之间有什么推导关系？",
        "answer": (
            "**偏导连续** $\\implies$ **可微** $\\implies$ **偏导存在** 且 **连续** $\\implies$ **极限存在**\n"
            "注意：偏导存在 $\\not\\implies$ 连续；连续 $\\not\\implies$ 偏导存在；偏导存在+连续 $\\not\\implies$ 可微。\n"
            "可微充要定义：$\\lim_{(\\Delta x,\\Delta y)\\to(0,0)} \\frac{\\Delta z - f_x\\Delta x - f_y\\Delta y}{\\sqrt{\\Delta x^2+\\Delta y^2}} = 0$"
        ),
        "condition": "先用定义求得 $f_x(0,0),\\ f_y(0,0)$，再验上述比值极限是否为 $0$。",
        "pitfall": "选填题误把“偏导存在且函数连续”当成可微的充分条件。",
    },
    {
        "id": "f_c6_2", "chapterId": "c6", "cardType": "formula", "title": "全微分与形式不变性",
        "prompt": "写出全微分 $dz$ 的公式及一阶全微分形式不变性的反用方法。",
        "answer": (
            "$dz = \\frac{\\partial z}{\\partial x}dx + \\frac{\\partial z}{\\partial y}dy$\n"
            "若题目给出 $dz = P\\,dx + Q\\,dy$（其中 $x,y$ 无论自变量或中间变量），直接反读 $\\frac{\\partial z}{\\partial x}=P,\\ \\frac{\\partial z}{\\partial y}=Q$。"
        ),
        "condition": "求函数在某点全微分前，先验证该点可微（或一阶偏导连续）。",
        "pitfall": "由 $dz=Pdx+Qdy$ 反求 $z$ 前应检查 $\\frac{\\partial P}{\\partial y} = \\frac{\\partial Q}{\\partial x}$。",
    },
    {
        "id": "f_c6_3", "chapterId": "c6", "cardType": "formula", "title": "多元复合二阶偏导链式法则",
        "prompt": "$z=f(u(x,y),v(x,y))$ 求 $\\frac{\\partial^2 z}{\\partial x\\partial y}$ 时，最容易漏掉哪一项？",
        "answer": (
            "$\\frac{\\partial z}{\\partial x} = f'_1 u_x + f'_2 v_x$\n"
            "$\\frac{\\partial^2 z}{\\partial x\\partial y} = (f''_{11}u_y + f''_{12}v_y)u_x + f'_1 u_{xy} + (f''_{21}u_y + f''_{22}v_y)v_x + f'_2 v_{xy}$"
        ),
        "condition": "若 $f$ 具有二阶连续偏导，则混合偏导相等 $f''_{12} = f''_{21}$。",
        "pitfall": "对 $f'_1$ 再求偏导时忘记 $f'_1$ 仍依赖中间变量 $(u,v)$，丢失二次链式项。",
    },
    {
        "id": "f_c6_4", "chapterId": "c6", "cardType": "formula", "title": "隐函数求偏导公式",
        "prompt": "由 $F(x,y,z)=0$ 确定的隐函数 $z=z(x,y)$，写出 $\\frac{\\partial z}{\\partial x}$ 与 $\\frac{\\partial z}{\\partial y}$。",
        "answer": (
            "$\\frac{\\partial z}{\\partial x} = -\\frac{F_x}{F_z},\\qquad \\frac{\\partial z}{\\partial y} = -\\frac{F_y}{F_z}\\quad (F_z\\ne 0)$\n"
            "求二阶偏导推荐**两边直接再对 $x$ 求导**（把 $z$ 看作 $x$ 的函数），比背商公式不易错。"
        ),
        "condition": "隐函数方程组求偏导直接对方程组两边求全微分再解线性方程组。",
        "pitfall": "套用 $-\\frac{F_x}{F_z}$ 时最容易漏掉前面的**负号**！",
    },
    {
        "id": "f_c6_5", "chapterId": "c6", "cardType": "formula", "title": "无条件极值 $AC-B^2$ 与拉格朗日乘数法",
        "prompt": "写出二元无条件极值判别量 $A,B,C$ 与条件极值拉格朗日函数构造方法。",
        "answer": (
            "驻点处记 $A=f_{xx},\\ B=f_{xy},\\ C=f_{yy}$：\n"
            "$AC-B^2 > 0 \\implies$ 有极值（$A>0$ 极小，$A<0$ 极大）；$AC-B^2 < 0 \\implies$ 非极值；$=0$ 失效。\n"
            "**条件极值**：令 $L(x,y,\\lambda)=f(x,y)+\\lambda\\varphi(x,y)$，解 $\\nabla L=0$。"
        ),
        "condition": "闭区域最值 = 内部驻点 + 边界条件极值/角点函数值全部比较大小。",
        "pitfall": "解拉格朗日方程组时忌直接约掉含 $x,y$ 的因子导致漏解，务必移项因式分解讨论 $=0$ 的情况。",
    },

    # c7: 二重积分 (4)
    {
        "id": "f_c7_1", "chapterId": "c7", "cardType": "formula", "title": "二重积分换序三步流程",
        "prompt": "累次积分交换积分次序的固定三步操作流程是什么？",
        "answer": (
            "1) **画草图**：由原上下限不等式画出区域 $D$ 并标清交点。\n"
            "2) **定次序**：X 型穿竖线、Y 型穿横线，“后积先定限”。\n"
            "3) **写新限**：若边界在某处出现折线，把区域 $D$ 拆成两块积分相加。"
        ),
        "condition": "见到 $\\int e^{y^2}dy,\\ \\int\\frac{\\sin x}{x}dx$ 等积不出原函数的累次积分，100% 是要换序！",
        "pitfall": "不画图凭脑想直接换限，导致上下限反置或漏拆区域。",
    },
    {
        "id": "f_c7_2", "chapterId": "c7", "cardType": "formula", "title": "极坐标变换与偏心圆定限",
        "prompt": "二重积分转极坐标公式是什么？偏心圆 $x^2+y^2=2ax$ 在极坐标下如何定限？",
        "answer": (
            "$x = r\\cos\\theta,\\quad y = r\\sin\\theta,\\quad dxdy = r\\,dr\\,d\\theta$\n"
            "偏心圆 $x^2+y^2=2ax$ 化为：$r = 2a\\cos\\theta$，$\\theta\\in\\left[-\\frac{\\pi}{2},\\frac{\\pi}{2}\\right]$"
        ),
        "condition": "区域含圆、扇形、圆环或被积函数含 $x^2+y^2,\\ y/x$ 时首选极坐标。",
        "pitfall": "90% 粗心失分点：$dxdy$ 换成 $dr\\,d\\theta$ 时忘乘雅可比因子 **$r$**！",
    },
    {
        "id": "f_c7_3", "chapterId": "c7", "cardType": "formula", "title": "普通对称性与轮换对称性",
        "prompt": "二重积分普通对称性（关于轴对称）与轮换对称性（关于 $y=x$ 对称）怎么用？",
        "answer": (
            "1) **普通对称**：$D$ 关于 $y$ 轴对称，被积函数关于 $x$ 奇零偶倍（关于 $x$ 轴对称则看 $y$）。\n"
            "2) **轮换对称**：$D$ 关于 $y=x$ 对称 $\\implies \\iint_D f(x,y)d\\sigma = \\iint_D f(y,x)d\\sigma = \\frac{1}{2}\\iint_D [f(x,y)+f(y,x)]d\\sigma$。"
        ),
        "condition": "对称性必须“区域对称”与“被积函数对称性”同时考察。",
        "pitfall": "区域只关于原点中心对称时，关于单个变量的奇偶性直接清零是**错误**的！",
    },
    {
        "id": "f_c7_4", "chapterId": "c7", "cardType": "formula", "title": "形心公式秒杀一次项积分",
        "prompt": "写出平面均匀薄片形心 $(\\bar{x},\\bar{y})$ 公式及其在二重积分中的逆用技巧。",
        "answer": (
            "$\\bar{x} = \\frac{\\iint_D x\\,dxdy}{S_D},\\qquad \\bar{y} = \\frac{\\iint_D y\\,dxdy}{S_D}$\n"
            "**秒杀逆用**：$\\iint_D (ax+by+c)\\,dxdy = (a\\bar{x}+b\\bar{y}+c)\\cdot S_D$"
        ),
        "condition": "圆心不在原点、但形心显而易见的圆盘或椭圆域积分一次项，直接代形心。",
        "pitfall": "逆用形心算积分时忘记乘以区域总面积 $S_D$。",
    },

    # c8: 常微分方程 (5)
    {
        "id": "f_c8_1", "chapterId": "c8", "cardType": "formula", "title": "一阶线性微分方程通解公式",
        "prompt": "写出 $y'+P(x)y=Q(x)$ 的标准通解公式（注意正负号位置）。",
        "answer": "$$y = e^{-\\int P(x)dx}\\left[\\int Q(x)\\,e^{\\int P(x)dx}\\,dx + C\\right]$$",
        "condition": "先将 $y'$ 系数化为 $1$；若 $x$ 对 $y$ 线性，只需将 $x,y$ 地位互换。",
        "pitfall": "括号外负指数 $e^{-\\int Pdx}$ 与括号内正指数 $e^{\\int Pdx}$ 写反或漏写括号外因子。",
    },
    {
        "id": "f_c8_2", "chapterId": "c8", "cardType": "formula", "title": "两类二阶可降阶方程（数二必考）",
        "prompt": "针对 $y''=f(x,y')$（缺 $y$）和 $y''=f(y,y')$（缺 $x$），分别怎么代换降阶？",
        "answer": (
            "1) **缺 $y$**（$y''=f(x,y')$）：设 $y'=p(x)$，则 $y'' = \\frac{dp}{dx}$。\n"
            "2) **缺 $x$**（$y''=f(y,y')$）：设 $y'=p(y)$，则 $y'' = p\\frac{dp}{dy}$。"
        ),
        "condition": "注意缺 $x$ 时必须用链式法则 $\\frac{dp}{dx}=\\frac{dp}{dy}\\frac{dy}{dx}=p\\frac{dp}{dy}$。",
        "pitfall": "把缺 $x$ 型方程的 $y''$ 错写成 $\\frac{dp}{dy}$ 少乘了一个 $p$！",
    },
    {
        "id": "f_c8_3", "chapterId": "c8", "cardType": "formula", "title": "二阶常系数齐次方程通解",
        "prompt": "写出 $y''+py'+qy=0$ 的特征方程 $r^2+pr+q=0$ 在三种特征根下的通解。",
        "answer": (
            "1) 两不等实根 $r_1\\ne r_2$：$y = C_1 e^{r_1 x} + C_2 e^{r_2 x}$\n"
            "2) 重实根 $r_1=r_2=r$：$y = (C_1 + C_2 x)e^{rx}$\n"
            "3) 共轭复根 $\\alpha\\pm i\\beta$：$y = e^{\\alpha x}(C_1\\cos\\beta x + C_2\\sin\\beta x)$"
        ),
        "condition": "若已知特解反求微分方程，先倒推特征根写出 $(r-r_1)(r-r_2)=0$ 得 $p,q$。",
        "pitfall": "共轭复根中三角函数里填虚部 $\\beta$ 错填成 $\\alpha$，或漏外层的 $e^{\\alpha x}$。",
    },
    {
        "id": "f_c8_4", "chapterId": "c8", "cardType": "formula", "title": "二阶常系数非齐次特解待定形式",
        "prompt": "自由项为 $P_m(x)e^{\\lambda x}$ 或 $e^{\\lambda x}[P_l(x)\\cos\\omega x+Q_n(x)\\sin\\omega x]$ 时特解 $y^*$ 怎么设？",
        "answer": (
            "1) $P_m(x)e^{\\lambda x}$：设 $y^* = x^k Q_m(x)e^{\\lambda x}$（$k\\in\\{0,1,2\\}$ 为 $\\lambda$ 作特征根的重数）\n"
            "2) $e^{\\lambda x}[P_l\\cos\\omega x+Q_n\\sin\\omega x]$：设 $y^* = x^k e^{\\lambda x}[R_m\\cos\\omega x+S_m\\sin\\omega x]$\n"
            "（其中 $m=\\max(l,n)$，$k\\in\\{0,1\\}$ 看 $\\lambda\\pm i\\omega$ 是否为特征根）"
        ),
        "condition": "自由项为多类相加时，按线性叠加原理分别设特解 $y_1^* + y_2^*$。",
        "pitfall": "忘记乘修正因子 $x^k$，导致代入方程左边直接归零解不出系数。",
    },
    {
        "id": "f_c8_5", "chapterId": "c8", "cardType": "formula", "title": "线性微分方程解的结构定理",
        "prompt": "非齐次线性方程特解 $y_1^*,y_2^*,y_3^*$ 的线性组合何时仍是齐次解或非齐次解？",
        "answer": (
            "1) $y_1^* - y_2^*$ 是对应齐次方程的解。\n"
            "2) $\\alpha y_1^* + \\beta y_2^*$ 为非齐次解 $\\iff \\alpha+\\beta=1$；为齐次解 $\\iff \\alpha+\\beta=0$。\n"
            "3) 二阶非齐次通解：$y = y_1^* + C_1(y_2^*-y_1^*) + C_2(y_3^*-y_1^*)$（$y_2^*-y_1^*,\\ y_3^*-y_1^*$ 无关）。"
        ),
        "condition": "记住叠加后常数项系数和必须为 $1$（非齐次）或 $0$（齐次）。",
        "pitfall": "选填直接写成 $y_1^* + C_1 y_2^* + C_2 y_3^*$ 忘记系数和限制。",
    },

    # c9: 数一二专项 (4)
    {
        "id": "f_c9_1", "chapterId": "c9", "cardType": "formula", "title": "曲率、曲率半径（数二必考）",
        "prompt": "写出直角坐标 $y=f(x)$ 与参数方程下的曲率公式 $K$ 及曲率半径 $R$。",
        "answer": (
            "直角坐标：$K = \\frac{|y''|}{(1+y'^2)^{3/2}}$\n"
            "参数方程：$K = \\frac{|x'y''-x''y'|}{(x'^2+y'^2)^{3/2}},\\qquad R = \\frac{1}{K}$"
        ),
        "condition": "曲率圆圆心位于曲线法线上朝凹侧距切点 $R$ 处。",
        "pitfall": "分母幂次是 $\\frac{3}{2}$ 不是 $\\frac{1}{2}$ 或 $2$，分子别忘绝对值！",
    },
    {
        "id": "f_c9_2", "chapterId": "c9", "cardType": "formula", "title": "平面曲线弧长公式（三种坐标系）",
        "prompt": "分别写出直角坐标、参数方程与极坐标 $r=r(\\theta)$ 的弧长积分公式。",
        "answer": (
            "1) **直角**：$s = \\int_a^b \\sqrt{1+y'^2}\\,dx$\n"
            "2) **参数**：$s = \\int_\\alpha^\\beta \\sqrt{x'^2+y'^2}\\,dt$\n"
            "3) **极坐标**：$s = \\int_\\alpha^\\beta \\sqrt{r^2+r'^2}\\,d\\theta$"
        ),
        "condition": "核心记住三种弧微分 $ds$，弧长和旋转曲面面积都靠它。",
        "pitfall": "极坐标弧微分把 $\\sqrt{r^2+r'^2}\\,d\\theta$ 误记成 $\\sqrt{1+r'^2}\\,d\\theta$！",
    },
    {
        "id": "f_c9_3", "chapterId": "c9", "cardType": "formula", "title": "旋转曲面侧面积公式（数二必考）",
        "prompt": "曲线 $y=f(x)\\ (y\\ge 0)$ 绕 $x$ 轴旋转一周所得旋转曲面侧面积 $S$ 公式是什么？",
        "answer": "$$S = 2\\pi\\int_a^b |y|\\sqrt{1+y'^2}\\,dx = 2\\pi\\int |y|\\,ds$$",
        "condition": "严格区分“旋转体体积 $\\pi\\int y^2 dx$”与“旋转面侧面积 $2\\pi\\int |y|\\,ds$”。",
        "pitfall": "求旋转面面积时把弧微分 $ds$ 误写成 $dx$！",
    },
    {
        "id": "f_c9_4", "chapterId": "c9", "cardType": "formula", "title": "定积分物理应用微元核心公式",
        "prompt": "写出抽水做功、液体静压力、变力做功与万有引力的微元表达式。",
        "answer": (
            "1) **变力做功**：$dW = F(x)\\,dx$\n"
            "2) **抽水做功**：$dW = \\rho g\\,A(y)(H-y)\\,dy$（截面积 $\\times$ 提升高度 $\\times\\ dy$）\n"
            "3) **液体静压力**：$dP = \\rho g\\,h(y)L(y)\\,dy$（水深 $\\times$ 宽度 $\\times\\ dy$）"
        ),
        "condition": "建立清晰的一维坐标系，分别写对截面积 $A(y)$ 与水深/提升距离。",
        "pitfall": "水深 $h(y)$ 与坐标 $y$ 的加减方向搞反。",
    },

    # l1: 线代第1章 行列式 (4)
    {
        "id": "f_l1_1", "chapterId": "l1", "cardType": "formula", "title": "行列式五大核心性质",
        "prompt": "设 $A,B$ 为 $n$ 阶方阵，写出 $|A^T|,\\ |kA|,\\ |AB|,\\ |A^{-1}|,\\ |A^*|$ 的公式。",
        "answer": (
            "$|A^T| = |A|,\\qquad |kA| = k^n|A|,\\qquad |AB| = |A||B|$\n"
            "$|A^{-1}| = |A|^{-1},\\qquad |A^*| = |A|^{n-1}$"
        ),
        "condition": "仅对方阵成立；注意加减法一般 $|A+B| \\ne |A|+|B|$。",
        "pitfall": "行列式外提公因子 $k$ 时每行提一次，共提 $k^n$ 不是 $k$！",
    },
    {
        "id": "f_l1_2", "chapterId": "l1", "cardType": "formula", "title": "三大经典数字行列式套路",
        "prompt": "行和相等、爪型/箭形、范德蒙德行列式分别怎么算？",
        "answer": (
            "1) **行和相等**：把第 $2\\sim n$ 列全加到第 $1$ 列，提取公因子化简。\n"
            "2) **爪型**：用对角线元素把第一行（或第一列）消成 $0$，化上/下三角。\n"
            "3) **范德蒙德**：$\\det V(x_1,\\dots,x_n) = \\prod_{1\\le j < i\\le n}(x_i - x_j)$。"
        ),
        "condition": "范德蒙德若按列递升次幂，先整体转置化为第 1 行全 $1$ 标准型。",
        "pitfall": "范德蒙德连乘顺序是“**大标减小标 $(x_i - x_j)$**”，正负号别写反。",
    },
    {
        "id": "f_l1_3", "chapterId": "l1", "cardType": "formula", "title": "拉普拉斯分块行列式展开",
        "prompt": "设 $A$ 为 $m$ 阶、$B$ 为 $n$ 阶方阵，写出主对角与副对角分块行列式公式。",
        "answer": (
            "$\\begin{vmatrix} A & O \\\\ C & B \\end{vmatrix} = |A||B|,\\qquad \\begin{vmatrix} O & A \\\\ B & C \\end{vmatrix} = (-1)^{mn}|A||B|$"
        ),
        "condition": "其中一对角块必须为全零矩阵 $O$，且注意块阶数分别为 $m,n$。",
        "pitfall": "副对角分块忘乘符号因子 $(-1)^{mn}$。",
    },
    {
        "id": "f_l1_4", "chapterId": "l1", "cardType": "formula", "title": "余子式与代数余子式组合求和",
        "prompt": "如何快速计算 $k_1 A_{i1} + k_2 A_{i2} + \\cdots + k_n A_{in}$ 的和？",
        "answer": (
            "1) 把原行列式 $|A|$ 的**第 $i$ 行**替换为 $[k_1,k_2,\\dots,k_n]$，算出新行列式即得。\n"
            "2) 若题目给余子式 $M_{ij}$，先用 $A_{ij}=(-1)^{i+j}M_{ij}$ 转化。\n"
            "3) **异行乘积定理**：第 $i$ 行元素乘第 $j$ 行代数余子式之和 $= 0\\ (i\\ne j)$。"
        ),
        "condition": "替换行法适用于任意线性组合，且不改变其余各行。",
        "pitfall": "题目给的是 $M_{ij}$（余子式）而非 $A_{ij}$，忘记补符号 $(-1)^{i+j}$。",
    },

    # l2: 线代第2章 矩阵 (5)
    {
        "id": "f_l2_1", "chapterId": "l2", "cardType": "formula", "title": "秩为 1 矩阵与高次幂",
        "prompt": "若 $A = \\alpha\\beta^T$（$\\alpha,\\beta$ 为非零列向量），$A^n$ 等于什么？",
        "answer": (
            "$$A^n = (\\beta^T\\alpha)^{n-1} A = (\\operatorname{tr}A)^{n-1} A$$"
        ),
        "condition": "其余方阵高次幂方法：拆 $A=kE+B$（$B^m=O$ 用二项展开）或相似对角化 $P\\Lambda^n P^{-1}$。",
        "pitfall": "指数是 $n-1$ 不是 $n$，且 $\\beta^T\\alpha = \\sum a_{ii}$ 是一个标量数。",
    },
    {
        "id": "f_l2_2", "chapterId": "l2", "cardType": "formula", "title": "伴随矩阵 $A^*$ 全部核心公式",
        "prompt": "由 $AA^*=A^*A=|A|E$ 推导出的 $(A^*)^{-1},\\ (kA)^*,\\ (A^*)^*,\\ |A^*|,\\ r(A^*)$ 是什么？",
        "answer": (
            "$A^{-1}=\\frac{A^*}{|A|},\\quad (A^*)^{-1}=\\frac{A}{|A|},\\quad (kA)^*=k^{n-1}A^*,\\quad (A^*)^*=|A|^{n-2}A$\n"
            "$r(A^*) = \\begin{cases} n, & r(A)=n \\\\ 1, & r(A)=n-1 \\\\ 0, & r(A)<n-1 \\end{cases}$"
        ),
        "condition": "处理含 $A^*$ 的抽象方程优先用 $AA^*=|A|E$ 或 $A^*=|A|A^{-1}$。",
        "pitfall": "$(kA)^*$ 误写成 $k^n A^*$（正确是 $k^{n-1}A^*$）；$r(A)=n-1$ 时 $r(A^*)=1$ 别忘。",
    },
    {
        "id": "f_l2_3", "chapterId": "l2", "cardType": "formula", "title": "分块矩阵求逆公式",
        "prompt": "写出主对角与副对角二阶分块矩阵的逆矩阵。",
        "answer": (
            "$\\begin{pmatrix} A & O \\\\ O & B \\end{pmatrix}^{-1} = \\begin{pmatrix} A^{-1} & O \\\\ O & B^{-1} \\end{pmatrix},\\qquad \\begin{pmatrix} O & A \\\\ B & O \\end{pmatrix}^{-1} = \\begin{pmatrix} O & B^{-1} \\\\ A^{-1} & O \\end{pmatrix}$"
        ),
        "condition": "$A, B$ 均为可逆方阵；口算校验乘回原矩阵是否等于 $E$。",
        "pitfall": "副对角分块求逆忘记把 $A^{-1}$ 与 $B^{-1}$ 的位置对调！",
    },
    {
        "id": "f_l2_4", "chapterId": "l2", "cardType": "formula", "title": "初等变换与初等矩阵“左行右列”",
        "prompt": "对 $A$ 作初等行变换或列变换等价于在 $A$ 的哪侧乘初等矩阵？如何解 $AX=B$？",
        "answer": (
            "**左行右列**：初等行变换 $= P\\cdot A$（左乘）；初等列变换 $= A\\cdot Q$（右乘）。\n"
            "解 $AX=B$：对 $[A\\mid B] \\xrightarrow{\\text{初等行变换}} [E\\mid A^{-1}B]$"
        ),
        "condition": "若解 $XA=B$，可作初等列变换或两边转置化为 $A^T X^T = B^T$ 再做行变换。",
        "pitfall": "对增广阵作行变换求逆时混入列变换导致结果全错。",
    },
    {
        "id": "f_l2_5", "chapterId": "l2", "cardType": "formula", "title": "矩阵的秩核心不等式",
        "prompt": "写出 $r(AB),\\ r(A+B),\\ AB=O$ 及 $r(A^TA)$ 的核心结论。",
        "answer": (
            "1) $r(AB) \\le \\min\\{r(A), r(B)\\}$；乘可逆阵秩不变。\n"
            "2) $r(A+B) \\le r([A,B]) \\le r(A)+r(B)$\n"
            "3) 若 $AB=O\\ (A_{m\\times s},B_{s\\times n}) \\implies r(A)+r(B) \\le s$\n"
            "4) 西尔维斯特：$r(AB) \\ge r(A)+r(B)-s$；且 $r(A^TA)=r(AA^T)=r(A)$"
        ),
        "condition": "遇到含转置积 $A^TA$、$A^T A x=0$ 题目立刻用 $r(A^TA)=r(A)$。",
        "pitfall": "$AB=O$ 时不等式右边是中间公共维数 **$s$**（$A$ 的列数 / $B$ 的行数），不是 $m$ 或 $n$！",
    },

    # l3: 线代第3章 向量组 (4)
    {
        "id": "f_l3_1", "chapterId": "l3", "cardType": "formula", "title": "线性表示与向量组等价秩条件",
        "prompt": "$\\beta$ 可由 $\\alpha_1,\\dots,\\alpha_s$ 线性表示（及唯一表示）、两向量组等价的秩充要条件是什么？",
        "answer": (
            "1) $\\beta$ 可由 $A=[\\alpha_1,\\dots,\\alpha_s]$ 线性表示 $\\iff Ax=\\beta$ 有解 $\\iff r(A)=r(A,\\beta)$。\n"
            "2) **唯一表示** $\\iff r(A)=r(A,\\beta)=s$。\n"
            "3) **向量组 $A,B$ 等价** $\\iff r(A)=r(B)=r(A,B)$。"
        ),
        "condition": "按列拼成矩阵，把一切向量问题翻译为矩阵秩与方程组解的问题。",
        "pitfall": "仅有 $r(A)=r(B)$ 只能说明“秩相等”（矩阵等价），推不出向量组等价！",
    },
    {
        "id": "f_l3_2", "chapterId": "l3", "cardType": "formula", "title": "线性相关与无关核心判别",
        "prompt": "向量组 $\\alpha_1,\\dots,\\alpha_s$ 线性无关 / 相关的等价条件与增减维数性质？",
        "answer": (
            "线性无关 $\\iff Ax=0$ 只有零解 $\\iff r(\\alpha_1,\\dots,\\alpha_s)=s$\n"
            "口诀：**部分相关 $\\Rightarrow$ 整体相关；整体无关 $\\Rightarrow$ 部分无关；低维无关添分量高维仍无关。**"
        ),
        "condition": "区分“多添分量（加维数）”与“多添向量（加个数）”。",
        "pitfall": "低维无关加维数仍无关，但多添几个向量可能立刻变成线性相关。",
    },
    {
        "id": "f_l3_3", "chapterId": "l3", "cardType": "formula", "title": "以少表多推论与空间维数",
        "prompt": "若向量组 $A$（$r$ 个）能由 $B$（$s$ 个）线性表示，且 $A$ 线性无关，则 $r,s$ 关系如何？",
        "answer": (
            "“以少不能表多”：必有 $r \\le s$。\n"
            "推论：$n$ 维空间中任意 $n+1$ 个向量必线性相关；任意极大无关组向量个数相等。"
        ),
        "condition": "常用于抽象证明题与推导出向量组秩 $r(A)$ 唯一性。",
        "pitfall": "不检验“$A$ 线性无关”直接用 $r\\le s$。",
    },
    {
        "id": "f_l3_4", "chapterId": "l3", "cardType": "formula", "title": "广义初等变换求极大无关组",
        "prompt": "用初等行变换同时求极大无关组和表示系数的操作规范是什么？",
        "answer": (
            "1) 将向量组按**列**排成矩阵 $A$（要表示的 $\\beta$ 放最后一列）。\n"
            "2) 只作**初等行变换**化为行最简形。\n"
            "3) 主元所在列对应的**原向量**构成极大无关组；其余列数字即表示系数。"
        ),
        "condition": "初等行变换不改变矩阵**列向量之间**的线性关系。",
        "pitfall": "按列排却手滑作了列变换，直接破坏向量之间的表示关系。",
    },

    # l4: 线代第4章 线性方程组 (4)
    {
        "id": "f_l4_1", "chapterId": "l4", "cardType": "formula", "title": "线性方程组解的判定全表",
        "prompt": "设 $A$ 为 $m\\times n$ 矩阵，写出 $Ax=0$ 与 $Ax=b$ 解的存在性与唯一性秩条件。",
        "answer": (
            "1) $Ax=0$：$r(A)=n \\iff$ 仅零解；$r(A)<n \\iff$ 有非零解（基础解系含 $n-r(A)$ 个）。\n"
            "2) $Ax=b$：$r(A)\\ne r(A\\mid b)$ 无解；$r(A)=r(A\\mid b)=n$ 唯一解；$=r < n$ 无穷多解。"
        ),
        "condition": "当 $A$ 为方阵时：$Ax=0$ 有非零解 $\\iff |A|=0$；$Ax=b$ 唯一解 $\\iff |A|\\ne 0$。",
        "pitfall": "用初等行变换判增广阵秩时，切勿将增广列与系数列互换。",
    },
    {
        "id": "f_l4_2", "chapterId": "l4", "cardType": "formula", "title": "基础解系与非齐次解结构",
        "prompt": "基础解系需满足哪三条件？已知 $k$ 个非齐次特解如何写通解？",
        "answer": (
            "基础解系三要素：全是解、线性无关、个数 $= n - r(A)$。\n"
            "非齐次性质：$\\eta_1 - \\eta_2$ 为齐次解；$\\alpha\\eta_1+\\beta\\eta_2$ 为非齐次解 $\\iff \\alpha+\\beta=1$。\n"
            "通解：$x = \\eta_1 + C_1(\\eta_2-\\eta_1) + \\cdots + C_{k-1}(\\eta_k-\\eta_1)$。"
        ),
        "condition": "验算所求基础解系个数是否严格等于自由变量个数 $n-r(A)$。",
        "pitfall": "忘记自由变量个数是 $n-r(A)$ 而误写成 $r(A)$。",
    },
    {
        "id": "f_l4_3", "chapterId": "l4", "cardType": "formula", "title": "两方程组公共解三大求法",
        "prompt": "求 $Ax=0$ 与 $Bx=0$（或已知一个通解求与另一个的公共解）有哪三种方法？",
        "answer": (
            "1) **联立法**：解齐次方程组 $\\begin{pmatrix} A \\\\ B \\end{pmatrix} x = 0$。\n"
            "2) **代入法**：把 $Ax=0$ 通解 $x = c_1\\xi_1+c_2\\xi_2$ 代入 $Bx=0$ 解系数关系。\n"
            "3) **通解相等法**：令 $c_1\\xi_1+c_2\\xi_2 = d_1\\eta_1+d_2\\eta_2$ 移项求解。"
        ),
        "condition": "一个给矩阵一个给基础解系时，“代入法”计算量最小。",
        "pitfall": "把“求公共解”（交集）和“证明同解”（集合相等）混为一谈。",
    },
    {
        "id": "f_l4_4", "chapterId": "l4", "cardType": "formula", "title": "两方程组同解的充要条件",
        "prompt": "$Ax=0$ 与 $Bx=0$ 同解（以及“$Ax=0$ 的解全满足 $Bx=0$”）的秩条件是什么？",
        "answer": (
            "1) $Ax=0$ 解全是 $Bx=0$ 的解 $\\iff r(A) = r\\begin{pmatrix} A \\\\ B \\end{pmatrix}$（必有 $r(A)\\ge r(B)$）。\n"
            "2) **同解** $\\iff r(A) = r(B) = r\\begin{pmatrix} A \\\\ B \\end{pmatrix}$。"
        ),
        "condition": "含参数同解问题：先解 $r(A)=r(B)$ 定参数候选值，再将共同基础解系回代验证。",
        "pitfall": "只令 $r(A)=r(B)$ 而不验证公共增广秩相等，充分性不成立！",
    },

    # l5: 线代第5章 特征值与相似 (5)
    {
        "id": "f_l5_1", "chapterId": "l5", "cardType": "formula", "title": "特征值五大核心性质",
        "prompt": "设 $n$ 阶矩阵 $A$ 特征值为 $\\lambda_1,\\dots,\\lambda_n$，写出迹、行列式、$f(A)$ 与 $A^{-1},A^*$ 的特征值。",
        "answer": (
            "$\\sum_{i=1}^n \\lambda_i = \\operatorname{tr}(A) = \\sum_{i=1}^n a_{ii},\\qquad \\prod_{i=1}^n \\lambda_i = |A|$\n"
            "$f(A)$ 的特征值为 $f(\\lambda_i)$（特征向量不变）\n"
            "$A^{-1}$ 特征值 $\\frac{1}{\\lambda_i},\\qquad A^*$ 特征值 $\\frac{|A|}{\\lambda_i}$"
        ),
        "condition": "不同特征值对应的特征向量必线性无关；特征向量绝对不能为零向量。",
        "pitfall": "不同特征值的特征向量之和不再是特征向量！",
    },
    {
        "id": "f_l5_2", "chapterId": "l5", "cardType": "formula", "title": "可相似对角化充要条件",
        "prompt": "$n$ 阶方阵 $A$ 可相似对角化（$A \\sim \\Lambda$）的充要条件与重根判别式是什么？",
        "answer": (
            "**充要条件**：$A$ 有 $n$ 个线性无关特征向量 $\\iff$ 对每个 $k$ 重特征值 $\\lambda_0$，有：\n"
            "$$n - r(\\lambda_0 E - A) = k$$\n"
            "**充分条件**：$A$ 有 $n$ 个互异特征值，或 $A$ 为实对称矩阵。"
        ),
        "condition": "遇含参数矩阵可对角化题，只查重根 $\\lambda_0$ 的矩阵秩 $r(\\lambda_0 E - A)$。",
        "pitfall": "重根时不计算 $r(\\lambda_0 E - A)$ 就妄下结论能否对角化。",
    },
    {
        "id": "f_l5_3", "chapterId": "l5", "cardType": "formula", "title": "矩阵相似 $A \\sim B$ 必要不变量",
        "prompt": "若 $A \\sim B$，有哪些量必定相等？反过来何时充分？",
        "answer": (
            "**必要条件**：$|\\lambda E-A|=|\\lambda E-B|$（特征值同）、$|A|=|B|$、$\\operatorname{tr}(A)=\\operatorname{tr}(B)$、$r(A)=r(B)$、$r(\\lambda E-A)=r(\\lambda E-B)$。\n"
            "**充分推论**：若 $A,B$ 都可对角化（如都是实对称阵），特征值相同 $\\iff A \\sim B$。"
        ),
        "condition": "选择题排错最快先对比迹 $\\operatorname{tr}$ 与行列式，再看能否对角化。",
        "pitfall": "两矩阵特征值相同但不可对角化时（如 $\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}$ 与 $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$），它们不相似！",
    },
    {
        "id": "f_l5_4", "chapterId": "l5", "cardType": "formula", "title": "实对称矩阵两大黄金性质",
        "prompt": "实对称矩阵 $A=A^T$ 在特征值与特征向量上有哪些独有性质？",
        "answer": (
            "1) 特征值全为实数，且必可正交相似对角化（存在正交阵 $Q$ 使 $Q^T A Q = \\Lambda$）。\n"
            "2) **不同特征值对应的特征向量互相正交**：$\\alpha_1^T \\alpha_2 = 0$。"
        ),
        "condition": "重根内部只需施密特正交化并单位化；与不同特征值向量已正交无需再算。",
        "pitfall": "拼装正交矩阵 $Q$ 时忘记把所有列向量**单位化**（除以模长）。",
    },
    {
        "id": "f_l5_5", "chapterId": "l5", "cardType": "formula", "title": "施密特正交化与反求矩阵 $A$",
        "prompt": "写出两向量施密特正交化公式，以及已知特征值/特征向量反求矩阵 $A$ 的公式。",
        "answer": (
            "正交化：$\\beta_1 = \\alpha_1,\\qquad \\beta_2 = \\alpha_2 - \\frac{(\\alpha_2,\\beta_1)}{(\\beta_1,\\beta_1)}\\beta_1$（再各自单位化）\n"
            "反求矩阵：$A = P\\Lambda P^{-1}$；若 $A$ 实对称，则 $A = Q\\Lambda Q^T$。"
        ),
        "condition": "实对称阵已知前两个不同特征值向量，第 3 个直接用正交方程 $\\alpha_1^T x=0,\\ \\alpha_2^T x=0$ 解出！",
        "pitfall": "正交化漏掉最后一步单位化，或分母写反成 $(\\alpha_2,\\alpha_2)$。",
    },

    # l6: 线代第6章 二次型 (4)
    {
        "id": "f_l6_1", "chapterId": "l6", "cardType": "formula", "title": "正交变换法 vs 配方法化标准形",
        "prompt": "正交变换法 $x=Qy$ 与配方法 $x=Cy$ 化标准形得到的结果有何本质区别？",
        "answer": (
            "1) **正交变换 $x=Qy$**：标准形平方项系数必为 $A$ 的**特征值**（保持向量的模 $\\|x\\|=\\|y\\|$）。\n"
            "2) **配方法 $x=Cy$**：仅保持**正负惯性指数 $p,q$ 不变**，系数不一定是特征值，但计算极快。"
        ),
        "condition": "求 $\\|x\\|=1$ 下的最值或题目指明正交变换，必用正交法；只求规范形/正负惯性指数/合同时首选配方法。",
        "pitfall": "配方法设 $y_1=\\dots$ 时变换矩阵 $C$ 必须可逆（含全部分量且满秩）。",
    },
    {
        "id": "f_l6_2", "chapterId": "l6", "cardType": "formula", "title": "等价、相似、合同三者关系",
        "prompt": "两实对称矩阵等价 ($A\\cong B$)、相似 ($A\\sim B$)、合同 ($A\\simeq B$) 的充要条件与包含关系？",
        "answer": (
            "**等价** $\\iff r(A)=r(B)$\n"
            "**相似** $\\iff$ 特征值全同（对实对称阵）\n"
            "**合同** $\\iff$ 正、负惯性指数 $(p,q)$ 全同\n"
            "实对称阵包含链：**相似 $\\implies$ 合同 $\\implies$ 等价**（逆推不成立）。"
        ),
        "condition": "判断两实对称阵合同，只需分别数出正特征值个数 $p$ 与负特征值个数 $q$。",
        "pitfall": "对一般非对称矩阵谈合同，或把非对称阵特征值当成惯性指数。",
    },
    {
        "id": "f_l6_3", "chapterId": "l6", "cardType": "formula", "title": "正定二次型五大充要条件",
        "prompt": "写出实对称矩阵 $A$ 正定的 5 个充要条件及 2 个常用必要排错条件。",
        "answer": (
            "**充要**：① $\\forall x\\ne 0,\\ x^T A x > 0$；② 全特征值 $\\lambda_i > 0$；③ 正惯性指数 $p=n$；\n"
            "④ 顺序主子式全 $>0$（$\\Delta_1>0,\\dots,\\Delta_n>0$）；⑤ 存在可逆阵 $D$ 使 $A = D^T D$。\n"
            "**必要**：$a_{ii} > 0$ 且 $|A| > 0$。"
        ),
        "condition": "选择题排错先验主对角元 $a_{ii}>0$ 与行列式 $|A|>0$；确定正定必验全部顺序主子式。",
        "pitfall": "仅满足 $a_{ii}>0$ 且 $|A|>0$ 并不正定（如 $\\begin{pmatrix}1&2&2\\\\2&1&2\\\\2&2&1\\end{pmatrix}$ 的 $\\Delta_2=-3<0$）！",
    },
    {
        "id": "f_l6_4", "chapterId": "l6", "cardType": "formula", "title": "二次型最值与几何圆锥曲面",
        "prompt": "在 $\\|x\\|^2=1$ 约束下，$f(x)=x^T A x$ 的最值等于什么？二次曲面表示椭球面的条件？",
        "answer": (
            "1) $\\max_{\\|x\\|=1} x^T A x = \\lambda_{\\max},\\qquad \\min_{\\|x\\|=1} x^T A x = \\lambda_{\\min}$\n"
            "2) $x^T A x = 1$ 为椭球面 $\\iff A$ 三个特征值全 $>0$（正定）。"
        ),
        "condition": "正交变换保模长 $\\|x\\| = \\|Qy\\| = \\|y\\|$。",
        "pitfall": "写二次型矩阵 $A$ 时，交叉项系数忘记除以 $2$（如 $4x_1 x_2$ 对应 $a_{12}=a_{21}=2$）。",
    },
]

# 36 High-yield Math II Concept Discrimination (概念辨析判断) Cards across all 15 chapters
MATH2_CONCEPTS = [
    # c1 (3)
    {
        "id": "q_c1_1", "chapterId": "c1", "cardType": "concept", "isTrue": False,
        "title": "绝对值连续与原函数连续",
        "prompt": "若 $|f(x)|$ 在 $x_0$ 处连续，则 $f(x)$ 在 $x_0$ 处必定连续。",
        "answer": "反例：取 $f(x)=\\begin{cases} 1, & x\\ge 0 \\\\ -1, & x<0 \\end{cases}$，则 $|f(x)|\\equiv 1$ 处处连续，但 $f(x)$ 在 $x=0$ 处为跳跃间断点。",
        "condition": "反之成立：$f(x)$ 在 $x_0$ 连续 $\\implies |f(x)|$ 在 $x_0$ 连续。",
        "pitfall": "绝对值会抹平正负跳跃，选填概念必考陷阱。",
    },
    {
        "id": "q_c1_2", "chapterId": "c1", "cardType": "concept", "isTrue": False,
        "title": "乘积极限存在性与因子存在性",
        "prompt": "若 $\\lim_{x\\to 0} [f(x)g(x)]$ 存在且 $\\lim_{x\\to 0} f(x)=0$，则 $\\lim_{x\\to 0} g(x)$ 必存在。",
        "answer": "反例：取 $f(x)=x,\\ g(x)=\\sin\\frac{1}{x}$，则 $\\lim_{x\\to 0} x\\sin\\frac{1}{x}=0$ 存在，但 $\\lim_{x\\to 0}\\sin\\frac{1}{x}$ 振荡不存在。",
        "condition": "仅当分母极限 $\\lim f(x) \\ne 0$ 时，才能由乘积与 $f$ 极限存在反推 $\\lim g(x)$ 存在。",
        "pitfall": "除法拆分极限之前忘了检查分母极限是否为 $0$。",
    },
    {
        "id": "q_c1_3", "chapterId": "c1", "cardType": "concept", "isTrue": True,
        "title": "单调有界数列收敛性",
        "prompt": "单调递增且有上界的数列 $\\{x_n\\}$ 必定收敛。",
        "answer": "这是数列极限存在的**单调有界准则**：单调递增有上界必收敛，单调递减有下界必收敛；反之任何收敛数列必定有界，但未必单调。",
        "condition": "注意“有上界”对应递增，“有下界”对应递减。",
        "pitfall": "考场证明题别把递增和下界配错对。",
    },

    # c2 (3)
    {
        "id": "q_c2_1", "chapterId": "c2", "cardType": "concept", "isTrue": False,
        "title": "对称差商极限 vs 可导",
        "prompt": "若极限 $\\lim_{h\\to 0} \\frac{f(x_0+h)-f(x_0-h)}{2h}$ 存在，则 $f(x)$ 在 $x_0$ 处可导。",
        "answer": "反例：取 $f(x)=|x|$ 在 $x_0=0$ 处，$\\frac{|h|-|{-h}|}{2h}\\equiv 0$ 极限为 $0$，但 $f(x)=|x|$ 在 $0$ 处不可导。",
        "condition": "可导要求左右导数都存在且相等，或等价定义满足“一动一静”。",
        "pitfall": "只要式子是双动点（括号内都没有固定点 $x_0$），即使极限存在也推不出可导。",
    },
    {
        "id": "q_c2_2", "chapterId": "c2", "cardType": "concept", "isTrue": False,
        "title": "导函数未必连续",
        "prompt": "若函数 $f(x)$ 在 $(-1,1)$ 内处处可导，则导函数 $f'(x)$ 在 $(-1,1)$ 内必定连续。",
        "answer": "反例：$f(x)=\\begin{cases} x^2\\sin\\frac{1}{x}, & x\\ne 0 \\\\ 0, & x=0 \\end{cases}$ 在 $\\mathbb{R}$ 上处处可导（$f'(0)=0$），但 $x\\ne 0$ 时 $f'(x)=2x\\sin\\frac{1}{x}-\\cos\\frac{1}{x}$ 在 $x\\to 0$ 时极限不存在，$f'(x)$ 在 $0$ 处振荡间断。",
        "condition": "达布定理说明导函数没有第一类间断点与无穷间断点，但可以有**振荡间断点**。",
        "pitfall": "用洛必达或题目条件时别默认“可导 $\\implies$ 导数连续”。",
    },
    {
        "id": "q_c2_3", "chapterId": "c2", "cardType": "concept", "isTrue": True,
        "title": "绝对值乘光滑因子可导充要条件",
        "prompt": "设 $g(x)$ 在 $x=a$ 处连续，则 $f(x)=|x-a|g(x)$ 在 $x=a$ 处可导的充要条件是 $g(a)=0$。",
        "answer": "推导：$f'_+(a)=\\lim_{x\\to a^+}\\frac{(x-a)g(x)}{x-a}=g(a)$，$f'_-(a)=-g(a)$。左右导数相等 $\\iff g(a)=-g(a) \\iff g(a)=0$。",
        "condition": "数二选填超高频秒杀结论（同理 $(x-a)$ 与 $\\sin|x-a|$）。",
        "pitfall": "前提要看清 $g(x)$ 在 $a$ 处连续。",
    },

    # c3 (3)
    {
        "id": "q_c3_1", "chapterId": "c3", "cardType": "concept", "isTrue": False,
        "title": "二阶导为 0 与拐点",
        "prompt": "若 $f(x)$ 二阶可导且 $f''(x_0)=0$，则点 $(x_0, f(x_0))$ 必是曲线 $y=f(x)$ 的拐点。",
        "answer": "反例：取 $f(x)=x^4$，在 $x=0$ 处 $f''(0)=0$，但在 $x=0$ 左右两侧 $f''(x)=12x^2>0$ 均不变号，故 $(0,0)$ 不是拐点而是极小值点。",
        "condition": "拐点要求 $f''(x)$ 在 $x_0$ 左右两侧**异号**（变号）。",
        "pitfall": "考题把驻点和拐点必要条件写成充分条件。",
    },
    {
        "id": "q_c3_2", "chapterId": "c3", "cardType": "concept", "isTrue": False,
        "title": "极值点未必是驻点",
        "prompt": "若 $x_0$ 是函数 $f(x)$ 的极值点，则必有 $f'(x_0)=0$。",
        "answer": "反例：$f(x)=|x|$ 在 $x_0=0$ 处取得极小值，但 $f'(0)$ 不存在（不可导点也可以是极值点）。",
        "condition": "费马引理前提是“**可导**且取极值 $\\implies f'(x_0)=0$”。",
        "pitfall": "做题找可疑极值点时漏掉导数不存在的尖点。",
    },
    {
        "id": "q_c3_3", "chapterId": "c3", "cardType": "concept", "isTrue": True,
        "title": "严格单调与驻点",
        "prompt": "在区间 $I$ 上严格单调递增的可导函数，其导函数在孤立点处可以等于 $0$。",
        "answer": "经典正例：$f(x)=x^3$ 在 $\\mathbb{R}$ 上严格单调递增，且 $f'(0)=0$（导数等于 $0$ 的点只有有限/孤立个时仍严格递增）。",
        "condition": "严格单调递增的充要条件是 $f'(x)\\ge 0$ 且不在任何子区间上恒为 $0$。",
        "pitfall": "误以为“严格递增”必须 $f'(x)$ 处处严格 $>0$。",
    },

    # c4 (2)
    {
        "id": "q_c4_1", "chapterId": "c4", "cardType": "concept", "isTrue": False,
        "title": "跳跃间断与原函数存在性",
        "prompt": "在 $[a,b]$ 上仅有有限个跳跃间断点的函数，在该区间上必定存在原函数。",
        "answer": "错误！由**达布定理**，导函数（如果存在原函数，原函数的导数就是 $f$）绝不可能出现跳跃间断或可去间断（第一类间断点）以及无穷间断点。",
        "condition": "有跳跃间断点的函数在区间上**可积**（有定积分），但**没有原函数**（不定积分不存在）！",
        "pitfall": "把“可积（定积分）”与“存在原函数（不定积分）”混为一谈！",
    },
    {
        "id": "q_c4_2", "chapterId": "c4", "cardType": "concept", "isTrue": True,
        "title": "连续函数必存在原函数",
        "prompt": "若 $f(x)$ 在 $[a,b]$ 上连续，则变上限积分 $F(x)=\\int_a^x f(t)\\,dt$ 必是 $f(x)$ 在 $[a,b]$ 上的一个原函数。",
        "answer": "这是微积分基本定理（原函数存在定理）：只要 $f$ 连续，其原函数就一定存在，即 $\\left(\\int_a^x f(t)\\,dt\\right)'=f(x)$。",
        "condition": "即使初等函数积不出初等表达式（如 $e^{x^2}$），它的原函数依然存在。",
        "pitfall": "不要以为“写不出初等函数”就等于“没有原函数”。",
    },

    # c5 (3)
    {
        "id": "q_c5_1", "chapterId": "c5", "cardType": "concept", "isTrue": True,
        "title": "有界且有限间断点必可积",
        "prompt": "若 $f(x)$ 在 $[a,b]$ 上有界且只有有限个间断点，则 $f(x)$ 在 $[a,b]$ 上必可积。",
        "answer": "正确！定积分可积的两个经典充分条件：① $[a,b]$ 连续；② $[a,b]$ 有界且至多有有限个间断点。",
        "condition": "注意若无界（如 $\\frac{1}{x}$ 在 $[0,1]$），则在常规意义下不可积（转为瑕积分讨论）。",
        "pitfall": "注意它可积，但如果有第一类间断点它仍没有原函数。",
    },
    {
        "id": "q_c5_2", "chapterId": "c5", "cardType": "concept", "isTrue": True,
        "title": "变上限积分函数的连续性",
        "prompt": "即使 $f(x)$ 在 $[a,b]$ 上有跳跃间断点，只要它可积，其变上限积分 $F(x)=\\int_a^x f(t)\\,dt$ 在 $[a,b]$ 上依然处处连续。",
        "answer": "正确！可积函数 $f$ 积分一次 $F(x)=\\int_a^x f(t)\\,dt$ 必**连续**；$f$ 遇跳跃间断点 $x_0$ 时，$F(x)$ 在 $x_0$ 连续但左右导数不相等（不可导）；$f$ 遇可去间断点 $x_0$ 时，$F(x)$ 甚至在 $x_0$ 可导！",
        "condition": "积分有“光滑提升”作用：可积 $\\xrightarrow{\\text{积分}}$ 连续；连续 $\\xrightarrow{\\text{积分}}$ 可导。",
        "pitfall": "常考分段函数变上限积分，分界点处 $F(x)$ 必连续。",
    },
    {
        "id": "q_c5_3", "chapterId": "c5", "cardType": "concept", "isTrue": False,
        "title": "反常积分收敛与被积函数趋于 0",
        "prompt": "若反常积分 $\\int_0^{+\\infty} f(x)\\,dx$ 收敛，则必有 $\\lim_{x\\to +\\infty} f(x) = 0$。",
        "answer": "错误！当 $f(x)$ 在无穷远处存在越来越窄、面积趋零的尖峰时（总面积有限），积分仍可收敛但极限不存在（反之 $\\lim_{x\\to+\\infty}f(x)$ 若存在，则必为 $0$）。",
        "condition": "对比级数 $\\sum u_n$：级数收敛必有通项 $\\to 0$，但积分收敛未必 $f(x)\\to 0$！",
        "pitfall": "把级数一般项趋于 0 的必要条件错搬到反常积分上。",
    },

    # c6 (3)
    {
        "id": "q_c6_1", "chapterId": "c6", "cardType": "concept", "isTrue": False,
        "title": "偏导存在与二元连续",
        "prompt": "若二元函数 $z=f(x,y)$ 在点 $(x_0,y_0)$ 处两个一阶偏导数 $f_x, f_y$ 都存在，则 $f(x,y)$ 在该点连续。",
        "answer": "反例：$f(x,y)=\\begin{cases} \\frac{xy}{x^2+y^2}, & x^2+y^2\\ne 0 \\\\ 0, & x^2+y^2=0 \\end{cases}$ 在 $(0,0)$ 处 $f_x(0,0)=f_y(0,0)=0$ 均存在，但沿 $y=x$ 趋近极限为 $\\frac{1}{2}\\ne 0$，不连续。",
        "condition": "偏导只看沿 $x$ 轴、$y$ 轴两条特殊直线方向的变化，管不到斜方向。",
        "pitfall": "多元微分概念辨析第一高频反例，务必熟背 $\\frac{xy}{x^2+y^2}$。",
    },
    {
        "id": "q_c6_2", "chapterId": "c6", "cardType": "concept", "isTrue": False,
        "title": "连续+偏导存在仍推不出可微",
        "prompt": "若 $z=f(x,y)$ 在点 $(0,0)$ 处连续，且 $f_x(0,0),\\ f_y(0,0)$ 都存在，则 $f(x,y)$ 在 $(0,0)$ 处可微。",
        "answer": "反例：$f(x,y)=\\sqrt{|xy|}$ 在 $(0,0)$ 处连续且 $f_x(0,0)=f_y(0,0)=0$，但 $\\lim_{x=y\\to 0}\\frac{|x|}{\\sqrt{2}|x|}=\\frac{1}{\\sqrt{2}}\\ne 0$，不可微。",
        "condition": "仅一元函数可导才等价于可微；二元函数需要用可微定义严格验证 $\\lim_{\\rho\\to 0}\\frac{o(\\rho)}{\\rho}=0$。",
        "pitfall": "记住“可偏导 + 连续 $\\not\\implies$ 可微”！",
    },
    {
        "id": "q_c6_3", "chapterId": "c6", "cardType": "concept", "isTrue": True,
        "title": "一阶偏导连续 $\\implies$ 可微",
        "prompt": "若函数 $z=f(x,y)$ 的一阶偏导数 $f_x(x,y),\\ f_y(x,y)$ 在点 $(x_0,y_0)$ 处连续，则 $f(x,y)$ 在 $(x_0,y_0)$ 处可微。",
        "answer": "正确！“偏导在某点连续”是多元函数在该点**可微的经典充分条件**（再进而推出在该点连续且偏导存在）。",
        "condition": "注意不需要“在某个邻域内偏导都连续”，只要偏导在 $(x_0,y_0)$ 邻域存在且在该点连续即可。",
        "pitfall": "别把它和“可微推不出偏导连续”（即充分非必要）搞反。",
    },

    # c7 (2)
    {
        "id": "q_c7_1", "chapterId": "c7", "cardType": "concept", "isTrue": True,
        "title": "二重积分轮换对称性",
        "prompt": "若积分区域 $D$ 关于直线 $y=x$ 对称，则 $\\iint_D f(x,y)\\,d\\sigma = \\iint_D f(y,x)\\,d\\sigma$ 恒成立（假定可积）。",
        "answer": "正确！将变量 $x$ 与 $y$ 互换地位，由于区域 $D$ 保持不变，两个积分值完全相等，可取平均 $\\frac{1}{2}\\iint_D [f(x,y)+f(y,x)]\\,d\\sigma$。",
        "condition": "注意只要求区域关于 $y=x$ 对称，对被积函数没有对称性要求。",
        "pitfall": "常见误区：以为圆域之外的非椭圆或三角域不能用——只要把 $x,y$ 互换不等式不变就能用。",
    },
    {
        "id": "q_c7_2", "chapterId": "c7", "cardType": "concept", "isTrue": True,
        "title": "区域关于原点对称时积分清零条件",
        "prompt": "若平面区域 $D$ 关于坐标原点对称，且 $f(-x,-y)=-f(x,y)$ 恒成立，则 $\\iint_D f(x,y)\\,d\\sigma = 0$。",
        "answer": "正确！注意当区域仅关于原点对称时，必须验证二元函数满足**联合变号** $f(-x,-y)=-f(x,y)$（例如 $f(x,y)=x+y$ 满足，但 $f(x,y)=xy$ 满足 $f(-x,-y)=+xy$ 就**不**清零！）。",
        "condition": "对比：若 $D$ 关于 $y$ 轴对称，才只需关于单个变量 $x$ 为奇函数。",
        "pitfall": "把仅关于原点对称的区域误当成关于坐标轴对称，把 $xy$ 直接清零！",
    },

    # c8 (2)
    {
        "id": "q_c8_1", "chapterId": "c8", "cardType": "concept", "isTrue": False,
        "title": "非齐次微分方程解的线性组合",
        "prompt": "若 $y_1^*(x),\\ y_2^*(x)$ 是非齐次线性微分方程 $y''+p(x)y'+q(x)y=f(x)$ 的两个特解，则对任意常数 $C_1,C_2$，$C_1 y_1^*+C_2 y_2^*$ 仍是该方程的解。",
        "answer": "错误！代入方程左边得到 $(C_1+C_2)f(x)$，只有当 $C_1+C_2 = 1$ 时它才是非齐次方程的解（当 $C_1+C_2=0$ 时是对应齐次方程的解）。",
        "condition": "齐次方程满足任意线性叠加，非齐次方程不满足随意叠加。",
        "pitfall": "选填必考题，算清楚系数之和 $C_1+C_2$ 等于 $1$ 还是 $0$。",
    },
    {
        "id": "q_c8_2", "chapterId": "c8", "cardType": "concept", "isTrue": True,
        "title": "非齐次两特解之差为齐次解",
        "prompt": "线性非齐次微分方程任意两个特解之差 $y_1^* - y_2^*$，一定是其对应齐次线性微分方程的解。",
        "answer": "正确！利用线性算子性质：$L[y_1^*-y_2^*] = L[y_1^*]-L[y_2^*] = f(x)-f(x) = 0$，故必为对应齐次方程的解。",
        "condition": "若 $y_1^*,y_2^*$ 不相等且线性无关，可由此构造齐次基础解系。",
        "pitfall": "注意若原方程是**非线性**微分方程（如含 $y^2$），该结论不成立。",
    },

    # c9 (2)
    {
        "id": "q_c9_1", "chapterId": "c9", "cardType": "concept", "isTrue": False,
        "title": "旋转曲面侧面积微元漏乘弧微分",
        "prompt": "连续曲线 $y=f(x)\\ (y\\ge 0,\\ a\\le x\\le b)$ 绕 $x$ 轴旋转一周所得旋转曲面的侧面积为 $S = 2\\pi\\int_a^b y\\,dx$。",
        "answer": "错误！侧面积必须用**弧长微元** $ds=\\sqrt{1+y'^2}\\,dx$，正确公式为：$S = 2\\pi\\int_a^b y\\sqrt{1+y'^2}\\,dx$。",
        "condition": "只有当 $y'=0$（水平直线）时 $ds$ 才退化为 $dx$。",
        "pitfall": "数二高频易错记忆点：体积是 $\\pi\\int y^2\\,dx$，侧面积是 $2\\pi\\int y\\,ds$。",
    },
    {
        "id": "q_c9_2", "chapterId": "c9", "cardType": "concept", "isTrue": True,
        "title": "极坐标平面曲线弧长公式",
        "prompt": "极坐标曲线 $r=r(\\theta)\\ (\\alpha\\le\\theta\\le\\beta)$ 的弧长公式为 $s = \\int_\\alpha^\\beta \\sqrt{r^2+r'^2}\\,d\\theta$。",
        "answer": "正确！由 $x=r\\cos\\theta,\\ y=r\\sin\\theta$ 求导算 $dx^2+dy^2 = (dr)^2 + r^2(d\\theta)^2 = (r'^2+r^2)d\\theta^2$ 即可直接推出。",
        "condition": "对比记住：极坐标**面积**为 $\\frac{1}{2}\\int r^2 d\\theta$，极坐标**弧长**为 $\\int\\sqrt{r^2+r'^2}\\,d\\theta$。",
        "pitfall": "切忌把 $\\sqrt{r^2+r'^2}$ 误写成直角形式 $\\sqrt{1+r'^2}$。",
    },

    # l1 (2)
    {
        "id": "q_l1_1", "chapterId": "l1", "cardType": "concept", "isTrue": False,
        "title": "行列式加法不分配",
        "prompt": "对于任意两个 $n$ 阶方阵 $A, B$，恒有 $|A+B| = |A| + |B|$。",
        "answer": "反例：取 $A=B=E_2$（2 阶单位矩阵），则 $|A+B| = |2E_2| = 2^2 = 4$，而 $|A|+|B| = 1+1 = 2$，两者不等。",
        "condition": "行列式具有**乘法**分配性 $|AB|=|A||B|$，绝对不具有加法分配性。",
        "pitfall": "同理 $(A+B)^{-1}\\ne A^{-1}+B^{-1}$。",
    },
    {
        "id": "q_l1_2", "chapterId": "l1", "cardType": "concept", "isTrue": True,
        "title": "数乘与伴随行列式公式",
        "prompt": "设 $A$ 为 $n$ 阶可逆方阵，则 $|kA| = k^n |A|$ 且 $|A^*| = |A|^{n-1}$ 均成立。",
        "answer": "正确！$kA$ 相当于每行都乘以 $k$，共提出 $n$ 个 $k$；对 $AA^*=|A|E$ 两边取行列式得 $|A||A^*|=|A|^n$，消去 $|A|$ 即得 $|A^*|=|A|^{n-1}$。",
        "condition": "当 $A$ 不可逆且 $n\\ge 2$ 时，$|A^*|=0=|A|^{n-1}$ 仍成立！",
        "pitfall": "把 $|kA|$ 错提成 $k|A|$ 是最可惜的送分失分点。",
    },

    # l2 (3)
    {
        "id": "q_l2_1", "chapterId": "l2", "cardType": "concept", "isTrue": False,
        "title": "矩阵乘法无零因子律",
        "prompt": "若矩阵 $A, B$ 满足 $AB = O$，则必有 $A=O$ 或 $B=O$。",
        "answer": "反例：取 $A=\\begin{pmatrix}1&0\\\\0&0\\end{pmatrix},\\ B=\\begin{pmatrix}0&0\\\\0&1\\end{pmatrix}$，均非零但 $AB=O$。",
        "condition": "仅当 $A$ 可逆时 $AB=O \\implies B=O$；一般情况得出 $r(A)+r(B)\\le s$（且 $B$ 的列全为 $Ax=0$ 的解）。",
        "pitfall": "把实数的零因子律与消去律照搬到矩阵乘法上！",
    },
    {
        "id": "q_l2_2", "chapterId": "l2", "cardType": "concept", "isTrue": False,
        "title": "幂等矩阵 $A^2=A$ 不止 $O$ 和 $E$",
        "prompt": "若 $n$ 阶方阵 $A$ 满足 $A^2 = A$，则必有 $A = O$ 或 $A = E$。",
        "answer": "反例：任何投影矩阵如 $A=\\begin{pmatrix}1&0\\\\0&0\\end{pmatrix}$ 都满足 $A^2=A$，但它既不是 $O$ 也不是 $E$。",
        "condition": "$A^2=A$ 只能推出两类重要结论：① 特征值只能取 $0$ 或 $1$；② $r(A)+r(E-A)=n$（因为 $A(E-A)=O$ 且 $A+(E-A)=E$）。",
        "pitfall": "由 $A(A-E)=O$ 误用实数分解得出 $A=O$ 或 $A=E$。",
    },
    {
        "id": "q_l2_3", "chapterId": "l2", "cardType": "concept", "isTrue": True,
        "title": "$A^T A$ 的秩恒等于 $A$ 的秩",
        "prompt": "对任意 $m\\times n$ 实矩阵 $A$，恒有 $r(A^T A) = r(AA^T) = r(A) = r(A^T)$。",
        "answer": "正确！证明核心：齐次方程组 $A^T A x = 0$ 与 $Ax = 0$ 同解（左乘 $x^T$ 得 $(Ax)^T(Ax)=\\|Ax\\|^2=0 \\implies Ax=0$），两者基础解系维数相同，故秩相等。",
        "condition": "注意必须是**实矩阵**；复矩阵则需取共轭转置 $A^H A$。",
        "pitfall": "记住这个超常用定理，线代大题证明秩必用。",
    },

    # l3 (2)
    {
        "id": "q_l3_1", "chapterId": "l3", "cardType": "concept", "isTrue": True,
        "title": "无关组增加维数（添分量）",
        "prompt": "若三维列向量组 $\\alpha_1, \\alpha_2$ 线性无关，则给它们各自增加第 4 个分量构成的四维向量组 $\\tilde{\\alpha}_1, \\tilde{\\alpha}_2$ 仍必线性无关。",
        "answer": "正确！口诀：“**低维无关添分量仍无关**（整体无关 $\\implies$ 部分无关的变形）；高维相关减分量仍相关”。因为 $k_1\\tilde{\\alpha}_1+k_2\\tilde{\\alpha}_2=0$ 前 $3$ 行必迫使 $k_1=k_2=0$。",
        "condition": "区分“添分量（增维数）”与“添向量（增个数）”：添向量可能变相关。",
        "pitfall": "经常把“增维”和“增向量个数”搞反。",
    },
    {
        "id": "q_l3_2", "chapterId": "l3", "cardType": "concept", "isTrue": False,
        "title": "向量组秩相等不等价于向量组等价",
        "prompt": "同维的两个向量组 $A$ 与 $B$，只要它们的秩相等（即 $r(A)=r(B)$），则向量组 $A$ 与 $B$ 必等价。",
        "answer": "反例：$\\alpha=(1,0)^T$ 与 $\\beta=(0,1)^T$ 秩都等于 $1$，但互不能线性表示，故**不等价**。",
        "condition": "向量组等价的充要条件是 $r(A)=r(B)=r(A,B)$；仅有 $r(A)=r(B)$（同型时）对应的是**矩阵等价**。",
        "pitfall": "把“矩阵等价（只需要秩相等）”和“向量组等价（需要张成同一子空间）”混为一谈！",
    },

    # l4 (2)
    {
        "id": "q_l4_1", "chapterId": "l4", "cardType": "concept", "isTrue": False,
        "title": "矩阵秩相等推不出方程组同解",
        "prompt": "对于同未知数个数的齐次线性方程组 $Ax=0$ 和 $Bx=0$，只要 $r(A)=r(B)$，它们就一定同解。",
        "answer": "反例：$x_1=0$ 与 $x_2=0$ 各自系数矩阵秩都为 $1$，但解空间完全不同（一个 $x_1=0$，一个 $x_2=0$）。",
        "condition": "同解充要条件是 $r(A)=r(B)=r\\begin{pmatrix} A \\\\ B \\end{pmatrix}$（确保解空间重合，而不只是维数相等）。",
        "pitfall": "秩相等只保证基础解系“个数相同”，不能保证解向量相同。",
    },
    {
        "id": "q_l4_2", "chapterId": "l4", "cardType": "concept", "isTrue": True,
        "title": "齐次唯一零解与非齐次至多一解",
        "prompt": "若齐次线性方程组 $Ax=0$ 只有零解，则非齐次线性方程组 $Ax=b$ 要么无解，要么有唯一解。",
        "answer": "正确！因为 $Ax=0$ 只有零解 $\\iff r(A)=n$（列满秩）。此时若 $r(A\\mid b)=r(A)=n$ 则唯一解；若 $r(A\\mid b)>r(A)$ 则无解，绝不会无穷多解。",
        "condition": "非齐次解的通用结构：$x = x^* + x_0$，有自由度才会产生无穷多解。",
        "pitfall": "注意没保证 $Ax=b$ 一定有解（除非 $A$ 是方阵，此时列满秩即满秩必有唯一解）。",
    },

    # l5 (2)
    {
        "id": "q_l5_1", "chapterId": "l5", "cardType": "concept", "isTrue": False,
        "title": "特征值相同未必相似",
        "prompt": "若两个 $n$ 阶矩阵 $A$ 与 $B$ 具有完全相同的特征值（含重数），则 $A$ 与 $B$ 必相似。",
        "answer": "反例：$A=\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$ 与 $B=\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}$ 特征值都是 $1,1$，但 $A$ 可对角化而 $B$ 不可对角化（$r(E-A)=0 \\ne 1=r(E-B)$），故不相似！",
        "condition": "若题目附加“$A,B$ 均为**实对称矩阵**”（或都可对角化），则特征值相同 $\\implies$ 相似！",
        "pitfall": "一般矩阵判相似绝不能只算特征多项式就下结论！",
    },
    {
        "id": "q_l5_2", "chapterId": "l5", "cardType": "concept", "isTrue": True,
        "title": "实对称矩阵不同特征值向量正交",
        "prompt": "实对称矩阵对应于不同特征值的特征向量必相互正交。",
        "answer": "正确！由 $A=A^T$，若 $A\\alpha_1=\\lambda_1\\alpha_1,\\ A\\alpha_2=\\lambda_2\\alpha_2\\ (\\lambda_1\\ne\\lambda_2)$，有 $\\lambda_1(\\alpha_1,\\alpha_2)=(\\lambda_1\\alpha_1)^T\\alpha_2=\\alpha_1^T A\\alpha_2=\\lambda_2(\\alpha_1,\\alpha_2)$，从而 $(\\alpha_1,\\alpha_2)=0$。",
        "condition": "对一般非对称矩阵，不同特征值的特征向量仅**线性无关**，不保证正交。",
        "pitfall": "大题中求第 $3$ 个特征向量时优先利用这一正交性质直接解方程组！",
    },

    # l6 (2)
    {
        "id": "q_l6_1", "chapterId": "l6", "cardType": "concept", "isTrue": False,
        "title": "主对角元正且 $|A|>0$ 未必正定",
        "prompt": "若实对称矩阵 $A$ 满足所有主对角线元素 $a_{ii}>0$ 且行列式 $|A|>0$，则 $A$ 必是正定矩阵。",
        "answer": "反例：$A=\\begin{pmatrix} 1 & 2 & 2 \\\\ 2 & 1 & 2 \\\\ 2 & 2 & 1 \\end{pmatrix}$ 满足 $a_{ii}=1>0$ 且 $|A|=5>0$，但二阶顺序主子式 $\\Delta_2 = \\begin{vmatrix}1&2\\\\2&1\\end{vmatrix} = -3 < 0$（特征值为 $5,-1,-1$），并非正定！",
        "condition": "$a_{ii}>0$ 且 $|A|>0$ 只是正定的**必要条件**，充要条件要求**所有**顺序主子式 $\\Delta_1,\\dots,\\Delta_n$ 全大于 $0$。",
        "pitfall": "选择题里专挑只给对角元与总行列式符号的迷惑选项。",
    },
    {
        "id": "q_l6_2", "chapterId": "l6", "cardType": "concept", "isTrue": True,
        "title": "实对称矩阵合同的充要条件",
        "prompt": "两个 $n$ 阶实对称矩阵 $A$ 与 $B$ 合同，当且仅当它们具有相同的正惯性指数与负惯性指数。",
        "answer": "正确！惯性定理指出二次型标准形中正、负平方项个数由矩阵本身唯一确定。数出特征值正数个数 $p$ 与负数个数 $q$，两者一致即合同。",
        "condition": "注意只要求“实对称阵”；合同要求正、负惯性指数**都**相等（等价只看 $p+q=r$）。",
        "pitfall": "别忘把二次型写成实对称矩阵再数正负特征值个数。",
    },

    # c1-c3 Foundation-Definition Discrimination (12 extra cards)
    {
        "id": "q_c1_4", "chapterId": "c1", "cardType": "concept", "isTrue": True,
        "title": "极限局部保号性（严格不等号）",
        "prompt": "若 $\\lim_{x\\to x_0} f(x) = A > 0$，则必存在 $x_0$ 的某去心邻域，使得该邻域内恒有 $f(x) > 0$。",
        "answer": "正确！这就是**极限局部保号性**：严格 $>0$ 可推出去心邻域内严格 $>0$；反之若去心邻域内 $f(x)>0$（或 $\\ge 0$）且极限存在，只能推出极限 $\\ge 0$（带等号）。",
        "condition": "只保**去心邻域**内的局部符号，管不到 $x_0$ 处的函数值 $f(x_0)$。",
        "pitfall": "逆推“由函数 $>0$ 推极限符号”时切记必须加等号 $\\ge 0$！",
    },
    {
        "id": "q_c1_5", "chapterId": "c1", "cardType": "concept", "isTrue": False,
        "title": "极限存在是有界性只在局部",
        "prompt": "若 $\\lim_{x\\to x_0} f(x)$ 存在，则函数 $f(x)$ 在其整个定义域内必定有界。",
        "answer": "错误！极限存在只能推出**局部有界性**（存在某个去心邻域有界），推不出整个定义域有界。反例：$f(x)=\\frac{1}{x}$ 在 $x_0=1$ 处极限为 $1$，但在定义域 $(0,+\\infty)$ 上无界。",
        "condition": "闭区间 $[a,b]$ 上连续的函数才必在 $[a,b]$ 整体有界。",
        "pitfall": "选填概念题故意把“某去心邻域有界”篡改成“定义域有界”。",
    },
    {
        "id": "q_c1_6", "chapterId": "c1", "cardType": "concept", "isTrue": False,
        "title": "加减法滥用一阶等价无穷小",
        "prompt": "计算 $\\lim_{x\\to 0}\\frac{\\tan x - \\sin x}{x^3}$ 时，因 $\\tan x \\sim x,\\ \\sin x \\sim x$，故分子可替换为 $x - x = 0$，极限为 $0$。",
        "answer": "错误！等价无穷小直接替换**仅限乘除因子**；加减法 $\\alpha - \\beta$ 若相消为 $0$ 则失效。用泰勒展开：$\\tan x - \\sin x = (x+\\frac{x^3}{3})-(x-\\frac{x^3}{6})+o(x^3)=\\frac{1}{2}x^3+o(x^3)$，正确极限为 $\\frac{1}{2}$。",
        "condition": "加减可用等价代换的充要条件是：替换后两项系数之和不为 $0$（同阶不抵消）。",
        "pitfall": "最容易随手做错的极低级失分点！",
    },
    {
        "id": "q_c1_7", "chapterId": "c1", "cardType": "concept", "isTrue": True,
        "title": "无穷小乘局部有界函数",
        "prompt": "若 $\\lim_{x\\to x_0}\\alpha(x)=0$，且函数 $g(x)$ 在 $x_0$ 的某去心邻域内有界，则 $\\lim_{x\\to x_0}\\alpha(x)g(x)=0$。",
        "answer": "正确！“无穷小 $\\times$ 有界变量 $=$ 无穷小”是极限基本性质（如 $\\lim_{x\\to 0} x\\sin\\frac{1}{x} = 0$）。",
        "condition": "同样对 $x\\to\\infty$ 与数列极限成立，且只需 $g(x)$ 在极限过程局部有界（如 $|\\sin\\cdot|\\le 1,\\ |\\cos\\cdot|\\le 1,\\ |\\arctan\\cdot|<\\frac{\\pi}{2}$）。",
        "pitfall": "不要看见 $\\sin\\frac{1}{x}$ 极限不存在就误判乘积极限不存在。",
    },
    {
        "id": "q_c2_4", "chapterId": "c2", "cardType": "concept", "isTrue": False,
        "title": "离散点列差商推不出可导",
        "prompt": "若数列极限 $\\lim_{n\\to\\infty}\\frac{f(x_0+1/n)-f(x_0)}{1/n}$ 存在，则 $f(x)$ 在 $x_0$ 处必可导。",
        "answer": "错误！反例较多：① $\\frac{1}{n}>0$ 只从右侧离散趋于 $0$，如 $f(x)=|x|$ 在 $x_0=0$ 处该数列极限为 $1$，但不可导；② 更极端地，即使双侧离散点列满足条件也管不到非离散实数点。",
        "condition": "导数定义要求连续变量 $\\Delta x \\to 0$ 从**正负两侧任意方式**趋近于 $0$。",
        "pitfall": "看到数列 $1/n$ 充当增量 $\\Delta x$，第一反应立刻排错！",
    },
    {
        "id": "q_c2_5", "chapterId": "c2", "cardType": "concept", "isTrue": True,
        "title": "一元函数可导与可微等价",
        "prompt": "一元函数 $y=f(x)$ 在点 $x_0$ 处可微的充要条件是它在 $x_0$ 处可导，且微分 $dy = f'(x_0)\\,dx$。",
        "answer": "正确！由 $\\Delta y = A\\Delta x + o(\\Delta x) \\iff \\lim_{\\Delta x\\to 0}\\frac{\\Delta y}{\\Delta x}=A$ 可知，对**一元函数**“可导 $\\iff$ 可微”完全等价。",
        "condition": "仅对一元函数等价；多元函数“偏导存在”推不出“可微”。",
        "pitfall": "做概念选择题先看清题目是一元函数还是二元函数！",
    },
    {
        "id": "q_c2_6", "chapterId": "c2", "cardType": "concept", "isTrue": False,
        "title": "连续函数未必有单侧导数",
        "prompt": "若函数 $f(x)$ 在点 $x_0$ 处连续，则 $f(x)$ 在 $x_0$ 处至少存在左导数或右导数。",
        "answer": "错误！反例：$f(x)=\\begin{cases} x\\sin\\frac{1}{x}, & x\\ne 0 \\\\ 0, & x=0 \\end{cases}$ 在 $x=0$ 处连续，但 $\\lim_{h\\to 0^+}\\frac{h\\sin(1/h)-0}{h}=\\lim_{h\\to 0^+}\\sin\\frac{1}{h}$ 振荡不存在，左导数也不存在。",
        "condition": "存在连续但处处不可导、处处无单侧导数的函数。",
        "pitfall": "不要以为“不可导只是左右导数不相等（尖点）”，还有极限根本不存在的情况。",
    },
    {
        "id": "q_c2_7", "chapterId": "c2", "cardType": "concept", "isTrue": True,
        "title": "可导偶函数的导数性质",
        "prompt": "若 $f(x)$ 在 $\\mathbb{R}$ 上可导且为偶函数，则其导函数 $f'(x)$ 必为奇函数且 $f'(0)=0$。",
        "answer": "正确！对 $f(-x)=f(x)$ 两边求导得 $-f'(-x)=f'(x)$，即 $f'(-x)=-f'(x)$（奇函数），代入 $x=0$ 得 $f'(0)=-f'(0)\\implies f'(0)=0$。",
        "condition": "同理可证：可导奇函数的导数是偶函数；可导周期函数的导数仍是同周期函数。",
        "pitfall": "若在 $x=0$ 不可导（如 $f(x)=|x|$），结论不成立。",
    },
    {
        "id": "q_c3_4", "chapterId": "c3", "cardType": "concept", "isTrue": False,
        "title": "罗尔定理漏掉闭区间连续",
        "prompt": "若 $f(x)$ 在 $(a,b)$ 内可导且 $f(a)=f(b)$，则必存在 $\\xi\\in(a,b)$ 使得 $f'(\\xi)=0$。",
        "answer": "错误！缺少“**在闭区间 $[a,b]$ 上连续**”条件。反例：$f(x)=\\begin{cases} x, & 0<x<1 \\\\ 0, & x=0\\text{ 或 }1 \\end{cases}$ 满足 $(0,1)$ 可导且 $f(0)=f(1)=0$，但 $f'(x)\\equiv 1\\ne 0$。",
        "condition": "三大中值定理证明题落笔必须核对并写明“$[a,b]$ 连续，$(a,b)$ 可导”。",
        "pitfall": "端点跳跃可使图像一路单调升高却强行拉回端点值！",
    },
    {
        "id": "q_c3_5", "chapterId": "c3", "cardType": "concept", "isTrue": False,
        "title": "拉格朗日定理端点无需可导",
        "prompt": "对函数 $f(x)$ 在 $[a,b]$ 上应用拉格朗日中值定理，必须要求 $f(x)$ 在闭区间 $[a,b]$ 上处处可导。",
        "answer": "错误！只需**闭区间 $[a,b]$ 连续、开区间 $(a,b)$ 可导**即可，不要求端点 $a,b$ 处可导（如 $f(x)=\\sqrt{x}$ 在 $[0,1]$ 上，在 $x=0$ 不可导但完全适用拉格朗日定理）。",
        "condition": "闭区间连续保证最值定理生效，开区间可导保证内部费马引理生效。",
        "pitfall": "别被选项里“在闭区间上可导”的多余条件绕晕。",
    },
    {
        "id": "q_c3_6", "chapterId": "c3", "cardType": "concept", "isTrue": True,
        "title": "泰勒两种余项的适用分工",
        "prompt": "求极限与极值局部性态首选**皮亚诺余项**泰勒公式；证明区间等式、不等式或高阶中值首选**拉格朗日余项**泰勒公式。",
        "answer": "正确！皮亚诺余项 $o((x-x_0)^n)$ 只描述 $x\\to x_0$ 时的局部无穷小阶数，算极限最简；拉格朗日余项 $\\frac{f^{(n+1)}(\\xi)}{(n+1)!}(x-x_0)^{n+1}$ 给出整体区间精确误差点 $\\xi$，适合大题证明。",
        "condition": "题干出现 $f''(x_0)=0$ 判极值/拐点用皮亚诺；出现“存在 $\\xi\\in(a,b)$ 使 $f''(\\xi)\\dots$”用拉格朗日余项。",
        "pitfall": "在区间大题证明里误写皮亚诺余项 $o((x-x_0)^n)$ 导致证不出中值点 $\\xi$。",
    },
    {
        "id": "q_c3_7", "chapterId": "c3", "cardType": "concept", "isTrue": True,
        "title": "皮亚诺余项泰勒公式展开条件",
        "prompt": "只要函数 $f(x)$ 在点 $x_0$ 处存在 $n$ 阶导数 $f^{(n)}(x_0)$，就可以写出它在 $x_0$ 处带皮亚诺余项 $o((x-x_0)^n)$ 的 $n$ 阶泰勒公式。",
        "answer": "正确！写带皮亚诺余项的 $n$ 阶泰勒公式只需要 $f(x)$ 在 $x_0$ 点 $n$ 阶可导（暗示 $n-1$ 阶导在 $x_0$ 某邻域存在），最后一次对 $(x-x_0)^n$ 用洛必达或导数定义即可证。",
        "condition": "反之写带**拉格朗日余项**的 $n$ 阶泰勒公式，则需要 $f$ 在包含 $x,x_0$ 的区间上 $n$ 阶导连续、开区间 $n+1$ 阶可导。",
        "pitfall": "区别两种余项各自所需的导数存在范围（单点 vs 区间）。",
    },
]

MATH2_CHAPTER_GUIDES = {
    "c1": {
        "summary": "极限是整个高数的地基：选填重概念陷阱（存在性、无穷小阶），大题重七种未定式算力与数列递推证明。",
        "archetypes": [
            {"name": "0/0 或 $\\infty/\\infty$ 未定式计算", "trigger": "先化简非零因子、拆出加减无关项，再确定用等价替换、泰勒展开还是洛必达。", "steps": ["① 先代入判断是不是真未定式", "② 乘除因子直接等价替换", "③ 出现加减相消用泰勒按“上下同阶”展开"]},
            {"name": "$1^\\infty$ 型幂指函数极限", "trigger": "底数趋近 $1$、指数趋近 $\\infty$，第一反应直接改写成 $\\exp\\big(\\lim (u-1)v\\big)$。", "steps": ["① 验证 $\\lim u = 1$ 且 $\\lim v = \\infty$", "② 计算 $(u-1)\\cdot v$ 的极限 $L$", "③ 最终结果为 $e^L$"]},
            {"name": "数列极限（夹逼与单调有界）", "trigger": "$n$ 项和/积无法直接求极限用夹逼；递推式 $x_{n+1}=f(x_n)$ 用单调有界。", "steps": ["① 先由 $A=f(A)$ 算出极限候选值 $A$", "② 证明单调性（作差 $x_{n+1}-x_n$ 或看 $f'(x)>0$）", "③ 数学归纳证有界性后取极限"]},
        ],
        "recallPrompts": [
            "能不看讲义默写出 $x\\to 0$ 时的 8 个泰勒展开与 $1-\\cos x,\\ x-\\sin x$ 等价无穷小吗？",
            "能说出 $1^\\infty$ 公式的严格使用前提，以及单调有界证明的 3 个固定步骤吗？",
        ],
    },
    "c2": {
        "summary": "求导是基本功：概念题死抠“一动一静”导数定义，计算题攻克反函数/参数/隐函数二阶导与高阶导。",
        "archetypes": [
            {"name": "导数定义与分段点可导性", "trigger": "题目出现 $f(x_0+h)$ 极限或抽象绝对值 $|x-a|g(x)$，立刻回到定义式与左右导数。", "steps": ["① 分段点/绝对值点分别算左导数与右导数", "② 抽象极限凑成 $\\frac{f(x_0+\\square)-f(x_0)}{\\square}$（必须有一静点）", "③ 检查 $f'(x_0)$ 是否存在"]},
            {"name": "隐函数与参数方程高阶求导", "trigger": "$x,y$ 混在一起或用参数 $t$ 表达，求二阶导务必再乘一次 $\\frac{dt}{dx}$。", "steps": ["① 求一阶导 $y'=\\frac{dy}{dx}$", "② 二阶导 $\\frac{d^2y}{dx^2} = \\frac{dy'/dt}{dx/dt}$", "③ 反函数二阶导分母是 $[f'(x)]^3$ 且带负号"]},
        ],
        "recallPrompts": [
            "为什么 $\\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0-h)}{2h}$ 存在推不出 $f(x)$ 在 $x_0$ 可导？",
            "参数方程求二阶导和反函数求二阶导，分母为什么都是三次方？",
        ],
    },
    "c3": {
        "summary": "高数上册最拉分的一章：中值证明题靠条件触发选定理，应用题靠一二阶导数分析单调、极值、凹凸与渐近线。",
        "archetypes": [
            {"name": "中值定理证明题（罗尔/拉格朗日/柯西/泰勒）", "trigger": "结论含 $f'(\\xi)$ 无端点联想罗尔构造；含 $f(b)-f(a)$ 联想拉格朗日；含 $f''(\\xi)$ 联想泰勒。", "steps": ["① 先核对闭区间连续、开区间可导", "② 把结论移项成 $F'(\\xi)=0$ 用还原法找辅助函数 $F(x)$", "③ 需要高阶导或中点信息时在特定点展开泰勒"]},
            {"name": "极值、凹凸拐点与渐近线", "trigger": "遇到拐点必须检验二阶导左右变号；渐近线必须分 $x\\to +\\infty$ 和 $x\\to -\\infty$ 求解。", "steps": ["① 找驻点与不可导点", "② 判一阶导或二阶导变号定极值/拐点（拐点写坐标 $(x_0,y_0)$）", "③ 铅直 $\\to$ 水平 $\\to$ 斜渐近线依次排查"]},
        ],
        "recallPrompts": [
            "遇到 $f'(\\xi)+k f(\\xi)=0$ 和 $x f'(\\xi)+n f(\\xi)=0$ 时，辅助函数 $F(x)$ 怎么一秒构造？",
            "为什么 $f''(0)=0$ 时 $x^4$ 在 $(0,0)$ 处不是拐点？",
        ],
    },
    "c4": {
        "summary": "不定积分决定了定积分、二重积分和微分方程的速度：核心是凑微分敏感度、根式三角代换和分部顺序。",
        "archetypes": [
            {"name": "凑微分与第二类换元", "trigger": "先看被积函数里有没有内层函数的导数因子；有根式且凑不动再做三角/整体根式代换。", "steps": ["① 拆项化简被积函数", "② 识别导数配对凑 $d(u(x))$", "③ 根式代换或倒代换后回代原变量并 $+C$"]},
            {"name": "分部积分与有理函数拆分", "trigger": "两类不同函数相乘用“反对幂指三”；分母次数高于分子先拆项或配方。", "steps": ["① 按“反对幂指三”确定放进 $dv$ 的函数", "② 套 $\\int u\\,dv = uv - \\int v\\,du$", "③ $e^{ax}\\sin bx$ 连续分部两次移项合并"]},
        ],
        "recallPrompts": [
            "$\\int\\frac{dx}{a^2+x^2},\\ \\int\\frac{dx}{x^2-a^2},\\ \\int\\sec x\\,dx$ 能脱口而出吗？",
            "为什么存在跳跃间断点的函数在区间上可积却没有原函数？",
        ],
    },
    "c5": {
        "summary": "数二高分命脉：变限积分、区间再现、Wallis 公式、反常积分敛散性、以及几何/物理应用几乎年年必考。",
        "archetypes": [
            {"name": "变限积分求导与化简", "trigger": "被积函数只要含 $x$，第一反应先把 $x$ 换元或拆项移出积分号再求导。", "steps": ["① 检查被积函数是否含求导变量 $x$", "② 变量代换（如 $u=x-t$）拆出 $x$", "③ 套变限求导公式 $f(\\psi(x))\\psi'(x)-f(\\varphi(x))\\varphi'(x)$"]},
            {"name": "对称性、区间再现与 Wallis 公式", "trigger": "积分限对称先判奇偶；出现 $x f(\\sin x)$ 或分子分母互补用区间再现 $x\\to a+b-x$。", "steps": ["① 观察积分上下限对称关系", "② 奇零偶倍或作替换 $t=a+b-x$ 相加", "③ $[0,\\pi/2]$ 上 $\\sin^n x$ 或 $\\cos^n x$ 直接点火"]},
        ],
        "recallPrompts": [
            "$\\int_0^x (x-t)f(t)\\,dt$ 求一阶导和二阶导分别等于什么？",
            "无穷限与瑕积分的 $p$ 审敛口诀是什么？极坐标面积公式前面的系数是多少？",
        ],
    },
    "c6": {
        "summary": "多元微分是数二稳定拿分点：概念题分清偏导存在/连续/可微逻辑关系，大题稳拿抽象链式求导与多元极值。",
        "archetypes": [
            {"name": "二元极限与可微性判定", "trigger": "问极限不存在找两条路径结果不同；判可微严格验证 $\\lim_{\\rho\\to 0}\\frac{\\Delta z - f_x\\Delta x - f_y\\Delta y}{\\sqrt{\\Delta x^2+\\Delta y^2}} = 0$。", "steps": ["① 先算偏导数 $f_x(0,0),\\ f_y(0,0)$", "② 写出线性主部 $\\Delta z - f_x\\Delta x - f_y\\Delta y$", "③ 用极坐标或夹逼算除以 $\\rho$ 的极限是否 $=0$"]},
            {"name": "抽象复合二阶偏导 & 多元极值", "trigger": "二阶偏导必须画树状图，牢记 $f'_1,\\ f'_2$ 依然是复合函数；条件极值用拉格朗日乘数法。", "steps": ["① 画出复合树状图逐枝求一阶偏导", "② 求二阶偏导时对 $f'_1,\\ f'_2$ 继续链式展开", "③ 无条件极值用 $AC-B^2$；条件极值构造 $L(x,y,\\lambda)$"]},
        ],
        "recallPrompts": [
            "多元函数“偏导存在”、“连续”、“可微”三者之间的推导和经典反例是什么？",
            "隐函数公式 $\\frac{\\partial z}{\\partial x} = -\\frac{F_x}{F_z}$ 的负号记牢了吗？",
        ],
    },
    "c7": {
        "summary": "数二每年必有一道 $10\\sim 12$ 分二重积分大题：胜负手在于画图定限、对称性化简与极坐标别漏乘 $r$。",
        "archetypes": [
            {"name": "交换积分次序与极坐标计算", "trigger": "被积函数积不出来立刻换序；区域是圆/扇形或被积含 $x^2+y^2$ 立刻转极坐标。", "steps": ["① 画出区域 $D$ 并标出全部边界交点", "② 优先利用奇偶对称、轮换对称和形心公式化简", "③ 转极坐标务必写 $dr\\,d\\theta$ 前的 $r$"]},
        ],
        "recallPrompts": [
            "偏心圆 $x^2+y^2=2ax$ 转极坐标后 $r$ 和 $\\theta$ 的积分上下限分别是什么？",
            "当区域仅关于原点对称时，被积函数满足什么条件积分才等于 $0$？",
        ],
    },
    "c8": {
        "summary": "微分方程题型高度固定：一阶看分离/齐次/线性，二阶看可降阶与常系数待定系数法，以及结合应用题列方程。",
        "archetypes": [
            {"name": "一阶与二阶微分方程求解", "trigger": "先看能否变量分离或改写成 $x$ 对 $y$ 的一阶线性；二阶缺项设 $p=y'$，常系数写特征方程。", "steps": ["① 识别方程类型并把最高阶导系数化为 $1$", "② 常系数非齐次确定 $\\lambda$ 是否是特征根（重数 $k$）", "③ 有初始条件最后代入定出 $C_1, C_2$"]},
        ],
        "recallPrompts": [
            "$y''=f(y, y')$（缺 $x$ 型）里 $y''$ 替换成什么？为什么不能写成 $\\frac{dp}{dy}$？",
            "能默写一阶线性通解公式与常系数非齐次特解里的 $x^k$ 规律吗？",
        ],
    },
    "c9": {
        "summary": "数一二专项占分不多但几乎年年出题，记住曲率、弧长、旋转面面积与物理微元即可稳定拿分。",
        "archetypes": [
            {"name": "曲率/弧长/旋转面/物理微元", "trigger": "看见弧长/侧面积先写出弧微分 $ds$；看见抽水/静压力先定坐标轴写水深与截面积。", "steps": ["① 区分侧面积 $2\\pi\\int |y|\\,ds$ 与体积 $\\pi\\int y^2\\,dx$", "② 物理应用先画出横截面，标出水深 $h(y)$", "③ 列微元积分并仔细计算"]},
        ],
        "recallPrompts": [
            "能准确区分旋转体体积和旋转面面积的公式吗？",
            "极坐标下弧长公式与参数方程曲率公式分别是怎样的？",
        ],
    },
    "l1": {
        "summary": "行列式重在计算技巧与性质串联：数字型抓零元与行和相等，抽象型死抓 $|kA|=k^n|A|$ 和特征值乘积。",
        "archetypes": [
            {"name": "$n$ 阶数字与抽象行列式", "trigger": "行和相等全加第1列；爪型消去第一行；分块用拉普拉斯；余子式组合用替换行法。", "steps": ["① 观察行和、对称性或大量零元素", "② 若求 $A_{ij}$ 线性组合，直接替换对应行再算新行列式", "③ 抽象矩阵用 $|AB|=|A||B|$ 与 $|kA|=k^n|A|$"]},
        ],
        "recallPrompts": [
            "副对角分块矩阵 $\\begin{vmatrix}O&A\\\\B&C\\end{vmatrix}$ 前面的符号因子是什么？",
            "如何用替换行法求余子式 $M_{ij}$（注意不是 $A_{ij}$）的线性组合？",
        ],
    },
    "l2": {
        "summary": "矩阵是线代的核心语言：伴随矩阵公式、初等变换“左行右列”与秩的 8 大不等式贯穿全书后面所有章节。",
        "archetypes": [
            {"name": "伴随矩阵、逆矩阵与秩的证明", "trigger": "看到 $A^*$ 想到 $AA^*=|A|E$；看到 $AB=O$ 想到 $r(A)+r(B)\\le s$ 与 $B$ 的列是 $Ax=0$ 的解。", "steps": ["① 用 $AA^*=|A|E$ 化简表达式", "② 用“左行右列”把变换翻译成可逆矩阵 $P,Q$ 乘法", "③ 证秩不等式优先用 $r(AB)\\le\\min\\{r(A),r(B)\\}$ 与 $r(A^TA)=r(A)$"]},
        ],
        "recallPrompts": [
            "$r(A^*)=n,\\ 1,\\ 0$ 分别对应 $r(A)$ 的什么取值？$(kA)^*$ 等于多少倍 $A^*$？",
            "$AB=O$ 且 $A$ 为 $m\\times s$ 矩阵时，为什么 $r(A)+r(B)\\le s$？",
        ],
    },
    "l3": {
        "summary": "向量组是最容易晕的章节，破局之道是全部翻译成“矩阵的秩”和“线性方程组是否有解”。",
        "archetypes": [
            {"name": "线性表示、相关无关与极大无关组", "trigger": "按列拼成矩阵 $A$：无关 $\\iff Ax=0$ 仅零解 $\\iff r(A)=s$；可表示 $\\iff r(A)=r(A,\\beta)$。", "steps": ["① 把向量组题目翻译成矩阵秩或方程组", "② 求极大无关组只能按列排并做初等行变换", "③ 低维无关“添分量”仍无关；“部分相关则整体相关”"]},
        ],
        "recallPrompts": [
            "为什么按列排好求极大无关组时只能做初等行变换，绝对不能做列变换？",
            "向量组等价和矩阵等价各自的充要条件有什么区别？",
        ],
    },
    "l4": {
        "summary": "方程组承上启下：把通解结构、自由变量、同解与公共解彻底拿下，线代就稳了一大半。",
        "archetypes": [
            {"name": "含参方程组求解 & 同解公共解", "trigger": "方阵含参先算 $|A|=0$ 找分界点；非方阵做初等行变换；同解必验 $r(A)=r(B)=r\\binom{A}{B}$。", "steps": ["① 化为行最简形确定自由变量与 $r(A)$", "② 分别写出齐次基础解系与非齐次特解", "③ 公共解把通解代入另一方程；同解必须保证两解空间一致"]},
        ],
        "recallPrompts": [
            "已知非齐次方程组 $3$ 个线性无关特解 $\\eta_1,\\eta_2,\\eta_3$，怎么写出通解？",
            "仅满足 $r(A)=r(B)$ 为什么不能说明 $Ax=0$ 和 $Bx=0$ 同解？",
        ],
    },
    "l5": {
        "summary": "线代大题绝对主力：重点围绕相似对角化、实对称阵正交化、反求矩阵 $A$ 三大套路。",
        "archetypes": [
            {"name": "实对称阵正交相似对角化", "trigger": "$A$ 是实对称阵必可正交化，不同特征值的特征向量已自动正交，只需重特征值内部施密特+单位化。", "steps": ["① 解 $|\\lambda E-A|=0$ 求出全部特征值", "② 对每个 $\\lambda$ 求 $(\\lambda E-A)x=0$ 基础解系", "③ 重根内部正交化，全部单位化拼成正交阵 $Q$"]},
        ],
        "recallPrompts": [
            "$A\\sim B$ 的 5 个必要条件是什么？什么时候由特征值相同可直接反推相似？",
            "实对称阵重特征值正交化时，还需要和不同特征值的向量再做正交化吗？",
        ],
    },
    "l6": {
        "summary": "二次型是特征值章节的自然延伸：正交法保留特征值，配方法只看正负惯性指数，正定判定必背 5 大充要条件。",
        "archetypes": [
            {"name": "化标准形、合同与正定判定", "trigger": "先把二次型写成对称矩阵 $A$（交叉项系数除以 $2$）；求最值或正交变换用 $Q$；只判合同用配方法或数特征值正负个数。", "steps": ["① 写出对称矩阵 $A$（$a_{ij}=\\text{交叉项}/2$）", "② 求特征值或配方得到标准形", "③ 判正定用“顺序主子式全 $>0$”或“特征值全 $>0$”"]},
        ],
        "recallPrompts": [
            "实对称矩阵等价、相似、合同三者各自充要条件和包含关系是什么？",
            "为什么只验证 $|A|>0$ 和主对角元 $a_{ii}>0$ 不能判定矩阵正定？",
        ],
    },
}

SAMPLE_408_FORMULAS = [
    {
        "id": "f_408_1", "chapterId": "408_ds", "cardType": "formula", "title": "时间复杂度常见阶排序",
        "prompt": "按增长速度从小到大排列常见时间复杂度阶。",
        "answer": "$O(1) < O(\\log_2 n) < O(n) < O(n\\log_2 n) < O(n^2) < O(2^n) < O(n!)$",
        "condition": "若双层循环内层每次倍增（`j*=2`），内层仅执行 $O(\\log_2 n)$ 次。",
        "pitfall": "别把等比缩放循环误当成 $O(n^2)$。",
    },
    {
        "id": "f_408_2", "chapterId": "408_ds", "cardType": "formula", "title": "二叉树结点与度核心公式",
        "prompt": "任意二叉树中叶结点数 $n_0$ 与度为 $2$ 的结点数 $n_2$ 满足什么关系？",
        "answer": "$n_0 = n_2 + 1$\n总结点 $n = n_0 + n_1 + n_2$，总边数 $= n - 1 = n_1 + 2n_2$",
        "condition": "完全二叉树总结点数为 $n$ 时：若 $n$ 为偶则 $n_1=1$，若 $n$ 为奇则 $n_1=0$。",
        "pitfall": "忘记完全二叉树中度为 $1$ 的结点最多只有 $1$ 个。",
    },
    {
        "id": "f_408_3", "chapterId": "408_co", "cardType": "formula", "title": "CPU 性能核心公式（主频与 CPI）",
        "prompt": "写出 CPU 执行时间与指令数 $IC$、$CPI$、主频 $f$ 的关系。",
        "answer": "$\\text{CPU时间} = \\frac{IC \\times CPI}{f} = IC \\times CPI \\times \\text{时钟周期}$",
        "condition": "多种指令混合时，$CPI = \\sum (\\text{指令占比}_i \\times CPI_i)$。",
        "pitfall": "混淆 $MIPS = \\frac{f}{CPI \\times 10^6}$ 与执行时间倒数。",
    },
    {
        "id": "f_408_4", "chapterId": "408_os", "cardType": "formula", "title": "PV 操作信号量物理意义",
        "prompt": "信号量 $S$ 初值为 $k\\ (k>0)$，当 $S = -m\\ (m>0)$ 时代表什么含义？",
        "answer": "$S=-m$ 表示当前无可用资源，且阻塞队列中共有 $m$ 个进程正在等待。",
        "condition": "$P(S)$ 使 $S\\leftarrow S-1$（若 $S<0$ 阻塞）；$V(S)$ 使 $S\\leftarrow S+1$（若 $S\\le 0$ 唤醒一个进程）。",
        "pitfall": "同步 $P$ 与互斥 $P$ 顺序写反会导致死锁。",
    },
    {
        "id": "q_408_1", "chapterId": "408_ds", "cardType": "concept", "isTrue": False,
        "title": "二叉排序树与平衡树概念辨析",
        "prompt": "对任意 $n$ 个互异关键字依次插入构造二叉排序树（BST），其平均查找长度必定是 $O(\\log_2 n)$。",
        "answer": "错误！若插入序列本身已基本有序（如 $1,2,3,\\dots,n$），BST 会退化为单支斜树，树高为 $n$，查找复杂度退化为 $O(n)$。",
        "condition": "只有经过平衡调整的平衡二叉树（AVL）或红黑树才保证树高始终为 $O(\\log_2 n)$。",
        "pitfall": "常在选择题中把 BST 最坏情况与平均情况混为一谈。",
    },
    {
        "id": "q_408_2", "chapterId": "408_os", "cardType": "concept", "isTrue": False,
        "title": "PV 互斥与同步加锁顺序",
        "prompt": "在“生产者-消费者”问题中，先执行互斥操作 `P(mutex)`，再执行同步操作 `P(empty)`，不会产生死锁。",
        "answer": "错误！若缓冲区已满，生产者先拿住 `mutex` 门锁并在 `P(empty)` 上睡眠等待，消费者此时因无法进入 `P(mutex)` 也全部阻塞，双方永久死锁！",
        "condition": "黄金准则：先 `P(同步资源)`，后 `P(mutex)`；`V` 操作顺序通常不引发死锁。",
        "pitfall": "408 操作系统 PV 大题每年最高频扣分点。",
    },
]

SAMPLE_408_GUIDES = {
    "408_ds": {
        "summary": "数据结构重在手写代码大题（链表、二叉树遍历、图 BFS/DFS）与手算查找/排序每趟状态。",
        "archetypes": [
            {"name": "链表原地逆置与快慢指针", "trigger": "见到链表找倒数第 $k$、中点、判环用双指针；逆置用头插法或三指针。", "steps": ["① 定义虚头结点简化边界", "② 先画 3 个结点指针指向草图", "③ 写伪代码/C 代码并检查空表边界"]},
        ],
        "recallPrompts": ["能用 3 个指针写出单链表原地逆置代码吗？", "完全二叉树 $n_0, n_1, n_2$ 怎么由总结点数 $n$ 直接推？"],
    },
    "408_co": {
        "summary": "计组核心在 IEEE 754 浮点数、Cache 映射与主存地址划分、流水线冒险与指令周期。",
        "archetypes": [
            {"name": "Cache-主存地址划分", "trigger": "主存地址 = 标记 Tag + 组号/行号 + 块内偏移，先看块大小定偏移位数。", "steps": ["① 算块内地址位数 $= \\log_2(\\text{块大小})$", "② 算组号位数 $= \\log_2(\\text{组数})$", "③ 剩余高位全归 Tag"]},
        ],
        "recallPrompts": ["能算出直接映射与 4 路组相联的 Tag、组号、块内偏移位数吗？", "IEEE 754 单精度偏置常数是多少？"],
    },
    "408_os": {
        "summary": "操作系统聚焦 PV 同步互斥大题、银行家算法、页式存储地址变换与文件混合索引。",
        "archetypes": [
            {"name": "PV 同步与互斥模板", "trigger": "先分清谁是互斥资源（初值 $1$）、谁是前驱后继同步（初值 $0$）、谁是空/满缓冲区。", "steps": ["① 列出所有并发进程与缓冲区", "② 同步 P 在前，互斥 P 在内（防死锁）", "③ 逐条检查是否可能饥饿或死锁"]},
        ],
        "recallPrompts": ["为什么“互斥 P 放在同步 P 之前”会导致死锁？", "多级页表访存几次内存？"],
    },
    "408_cn": {
        "summary": "计网核心在子网划分 CIDR、滑动窗口/CSMA-CD、TCP 三次握手与拥塞控制计算。",
        "archetypes": [
            {"name": "TCP 拥塞窗口与子网聚合", "trigger": "慢开始指数翻倍，达到 `ssthresh` 后线性 $+1$，超时门限减半回到 $1$。", "steps": ["① 画出轮次-`cwnd` 折线图", "② 区分超时与 3 次冗余 ACK 的区别", "③ 实际发送窗口 $= \\min(rwnd, cwnd)$"]},
        ],
        "recallPrompts": ["TCP 收到 3 个冗余 ACK 和发生超时时，`ssthresh` 和 `cwnd` 分别怎么变？", "路由聚合求最长前缀匹配的步骤是什么？"],
    },
}
