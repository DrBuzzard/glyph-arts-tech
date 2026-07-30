# Ch.3 · Velocity Analysis

Chapter 2 found the positions of the links. The time derivative of the positions gives the velocities. The velocity equations are linear. They have one solution, not the two branches of the position quadratic.

## 3.1 · Differentiate the Vector Loop

Start from the four-bar loop equation. The link lengths $a, b, c, d$ are constant. The angles change with time:

$$ a\,e^{i\theta_2} + b\,e^{i\theta_3} - c\,e^{i\theta_4} - d = 0 $$

Differentiate with respect to time. Only the angles change. Write $\omega = \dfrac{d\theta}{dt}$ for angular velocity:

$$ i\,a\,\omega_2\,e^{i\theta_2} + i\,b\,\omega_3\,e^{i\theta_3} - i\,c\,\omega_4\,e^{i\theta_4} = 0 $$

This is the **velocity loop equation**. The factor $i$ shows that each velocity is perpendicular to its link.

## 3.2 · Solve for the Angular Velocities

Cancel the common factor $i$. Divide the equation into its real part and its imaginary part:

$$ a\,\omega_2\cos\theta_2 + b\,\omega_3\cos\theta_3 - c\,\omega_4\cos\theta_4 = 0 $$

$$ a\,\omega_2\sin\theta_2 + b\,\omega_3\sin\theta_3 - c\,\omega_4\sin\theta_4 = 0 $$

The input $\omega_2$ is known. The angles $\theta_3$ and $\theta_4$ come from Chapter 2. As a result, these are **two linear equations with two unknowns**, $\omega_3$ and $\omega_4$. The solution is:

$$ \omega_3 = \frac{a\,\omega_2}{b}\,\frac{\sin(\theta_4 - \theta_2)}{\sin(\theta_3 - \theta_4)}, \qquad \omega_4 = \frac{a\,\omega_2}{c}\,\frac{\sin(\theta_2 - \theta_3)}{\sin(\theta_4 - \theta_3)} $$

The two results become very large when $\sin(\theta_3 - \theta_4)$ goes to zero. At that point, the coupler and the rocker are in one line. This is a toggle position. The transmission angle from Chapter 2 shows the same condition.

## 3.3 · Velocity of a Point

For a point on a link that turns, the velocity is the cross product of the angular velocity and the position vector. The crank tip $A$ has the speed $a\,\omega_2$, perpendicular to the crank:

$$ \vec{v}_A = \vec{\omega}_2 \times \vec{r}_A $$

The coupler point $P$ is on the coupler. The coupler moves with $A$, and it also turns at $\omega_3$. The velocity of $P$ is the **relative-velocity** sum:

$$ \vec{v}_P = \vec{v}_A + \vec{\omega}_3 \times \vec{r}_{P/A} = \vec{v}_A + \omega_3\,(\hat{z} \times \vec{r}_{P/A}) $$

## 3.4 · The Instant Center of Velocity

At each instant, a rigid body in plane motion turns about one point. This point is the **instant center**. The instant center can be off the body. It is at infinity when the body is in pure translation. For the coupler of the four-bar linkage, the instant center is at the intersection of the extended crank line and the extended rocker line. With the instant center known, the speed of each coupler point is:

$$ v_P = \omega_3 \cdot r_{P/\text{IC}} $$

$r_{P/\text{IC}}$ is the distance from the instant center to $P$. **Kennedy's theorem** gives the structure: for three rigid bodies, the three instant centers are on one straight line.

## 3.5 · Velocity Ratio and Mechanical Advantage

The ratio $\omega_4 / \omega_2$ is the velocity ratio of the linkage. The power in is equal to the power out, if there is no friction. As a result, a low output speed gives a high output force. The mechanical advantage is the inverse of the velocity ratio. Near a toggle position, the mechanical advantage becomes very large. The linkage changes all of its speed into force, or it locks. A rock crusher uses this effect.

> **Note:** Open the [four-bar simulation](sim-four-bar-linkage.html). Turn the crank at a constant speed. The rocker speed increases and decreases in each cycle. The equations above give this change.

---

*These notes are our own summary of standard planar-kinematics methods. They go with R. L. Norton, Design of Machinery. Read them with the velocity-analysis chapter.*
