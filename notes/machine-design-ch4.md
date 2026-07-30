# Ch.4 · Shop Kinematics: Reading the Old Machines

The machines in [the stacks](library.html#stacks) are built from the mechanisms of Chapters 1 to 3. This chapter connects the two. Each section takes one machine from the old books and analyzes it with the loop, velocity, and force methods you now have. Keep the book on one screen. Keep these notes on the other.

## 4.1 · The Lathe Cuts a Thread with a Velocity Ratio

*Text: [How to Run a Lathe](https://archive.org/details/how_to_run_a_lathe_1934) (South Bend, 1934) and [Turning and Boring](https://archive.org/details/turningandborin00jonegoog) (Jones, 1914).*

A lathe cuts a thread when the tool advances one fixed distance for each spindle revolution. The lead screw moves the carriage. Gears connect the spindle to the lead screw. The whole problem is one velocity ratio.

Let the lead screw have $N_s$ threads per inch. Let the thread to cut have $N_c$ threads per inch. The carriage must advance $1/N_c$ inch per spindle revolution. One lead-screw revolution advances the carriage $1/N_s$ inch. Divide the two:

$$ \frac{\omega_{\text{screw}}}{\omega_{\text{spindle}}} = \frac{N_s}{N_c} = \frac{\text{driver teeth}}{\text{driven teeth}} $$

This is the change-gear rule that the old books state without proof. Example: the South Bend lead screw has 8 threads per inch. To cut 12 threads per inch, the ratio is $8/12 = 2/3$. A 32-tooth driver gear and a 48-tooth driven gear give this ratio.

> **Note:** Open the [lathe simulation](sim-lathe.html). Pick a thread. The gears swap and the lead screw changes speed. The thread pitch on the work changes with them.

## 4.2 · Back Gears Trade Speed for Torque

*Text: [The Complete Practical Machinist](https://archive.org/details/completepractic01rosegoog) (Rose, 1876).*

Rose tells the machinist to engage the back gears for large work. The reason is the power balance. Power passes through a gear train almost unchanged, so torque and speed trade places:

$$ P = T\,\omega \qquad\Longrightarrow\qquad T_2 = R\,T_1, \qquad \omega_2 = \frac{\omega_1}{R} $$

A typical back-gear ratio is $R \approx 6$. The spindle turns 6 times slower and pushes 6 times harder, minus friction. The book's rule "large work, slow speed" is the constant-cutting-speed equation:

$$ v_{\text{cut}} = \omega\,r $$

The cutting speed $v_{\text{cut}}$ that the tool steel can stand is near constant. When the radius $r$ grows, the speed $\omega$ must fall. The torque demand grows at the same time. The back gears supply both changes at once.

## 4.3 · The Shaper's Quick Return Is a Timing Problem

*Text: [Modern Machine-Shop Practice](https://archive.org/details/modern-machine-shop-practice-vol-1) (Rose, 1887).*

A shaper cuts on the forward stroke only. The return stroke makes no chips, so it must be fast. The crank shaper does this with a slotted-arm mechanism. A crank pin turns at constant speed inside a slotted arm. The arm pivots below the crank. The arm swings slowly through one arc and quickly through the other.

The extreme positions of the arm occur where the arm is tangent to the crank circle. With crank radius $r$ and pivot distance $d$:

$$ \sin\varphi = \frac{r}{d}, \qquad Q = \frac{t_{\text{cut}}}{t_{\text{return}}} = \frac{180^\circ + 2\varphi}{180^\circ - 2\varphi} $$

Example: set $r = d/2$. Then $\varphi = 30^\circ$ and $Q = 240/120 = 2$. The cutting stroke gets two thirds of the cycle at low speed. The return gets one third at high speed. This is position analysis (Chapter 2) applied to time. A constant input speed gives a planned, non-constant output speed.

> **Note:** Open the [four-bar simulation](sim-four-bar-linkage.html). Turn the crank at a constant speed. The rocker moves slowly in one direction and quickly in the other. Every quick-return mechanism uses this asymmetry on purpose.

## 4.4 · The Power Press Is a Slider-Crank with a Flywheel

*Text: [Punches, Dies and Tools for Manufacturing in Presses](https://archive.org/details/punchesdiesandt00woodgoog) (Woodworth, 1907).*

Die work runs in a power press. The press slide is a slider-crank: crank radius $r$, connecting rod length $l$, slide position $x$ measured from the crank center:

$$ x = r\cos\theta + \sqrt{l^2 - r^2\sin^2\theta} $$

Differentiate for the slide speed. To a close approximation:

$$ |v| \approx r\,\omega\left(\sin\theta + \frac{r}{2l}\sin 2\theta\right) $$

At the dead centers, both sine terms go to zero, so $v \to 0$. Power is force multiplied by velocity, $P = F\,v$. A small $v$ permits a very large $F$. The press develops its greatest force exactly where the die does its work: at the bottom of the stroke. This is the toggle effect from Chapter 3, built into every press.

Kinetics sizes the flywheel. The force to punch a round hole is the sheared area multiplied by the shear strength:

$$ F = \pi\,d\,t\,\tau $$

Example with Woodworth-era numbers: a 1 inch hole in 1/4 inch mild steel, with $\tau = 50{,}000$ psi, needs $F = \pi (1)(0.25)(50{,}000) \approx 39{,}000$ lb, about 20 tons. The force falls as the slug shears, so the work is near half the peak force multiplied by the thickness: $W \approx 4{,}900$ in·lb. The flywheel supplies this energy and slows a little:

$$ \tfrac{1}{2}\,I\,(\omega_1^2 - \omega_2^2) = W $$

The motor is small, and it restores the flywheel speed between strokes. This is $T = I\alpha$ from Chapter 1, put to work.

> **Note:** Open the [die press simulation](sim-die-press.html). Watch the flywheel sparkline dip at each punch. Make the stock thicker. The dip grows, exactly as the energy equation predicts.

## 4.5 · The Procedure: Read a Machine Like an Engineer

The old authors give rules. The analysis gives reasons. Keep both. Do this for each machine in [the stacks](library.html#stacks):

1. Find the links. The frame is the ground link.
2. Find the joints. Name the type of each joint.
3. Count the mobility with the Gruebler equation (Chapter 1).
4. Write the vector loop for the working mechanism (Chapter 2).
5. Differentiate the loop for the velocity ratio (Chapter 3).
6. Model the mechanism in CAD. Turn the input. Compare the motion with the book's description.

> **Note:** Open the [exploded view of the arm](sim-arm-exploded.html) to practice steps 1 to 3 on a machine you can take apart. Then apply the same steps to the shaper plate in Rose, Vol. 1.

---

*These notes are our own analysis of machines described in the public-domain texts linked above, with methods from R. L. Norton, Design of Machinery. Read them with the stacks open.*
