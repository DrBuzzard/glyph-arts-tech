# Ch.2 · Position Analysis: The Vector Loop

Chapter 1 counted the inputs of a mechanism. This chapter finds the positions. The drive angle is known. Where is each link? Position analysis answers this question. The vector loop is the tool.

## 2.1 · Links as Vectors

Make each link a vector. The length of the vector is constant. The angle can change. Go around a closed mechanism, link by link. The vectors make a closed polygon, because the path comes back to its start. Write this closure as an equation. That equation controls the full mechanism.

## 2.2 · The Vector Loop Equation

Give numbers to the links of the four-bar linkage: ground (1), crank (2), coupler (3), rocker (4). Their lengths are $d, a, b, c$. Go around the loop and back to the start:

$$ \vec{R}_2 + \vec{R}_3 - \vec{R}_4 - \vec{R}_1 = 0 $$

Write the same equation with complex exponentials. Put the ground along the $x$ axis, so $\theta_1 = 0$:

$$ a\,e^{i\theta_2} + b\,e^{i\theta_3} - c\,e^{i\theta_4} - d = 0 $$

This one equation holds the full geometry of the linkage.

## 2.3 · Solve for the Unknown Angles

The input crank angle $\theta_2$ is known. The unknowns are $\theta_3$ and $\theta_4$. Divide the loop equation into its real part and its imaginary part:

$$ a\cos\theta_2 + b\cos\theta_3 - c\cos\theta_4 - d = 0 $$

$$ a\sin\theta_2 + b\sin\theta_3 - c\sin\theta_4 = 0 $$

These are two equations with two unknowns. Remove $\theta_3$ to get one equation in $\theta_4$. The half-angle substitution $t = \tan(\theta_4/2)$ changes that equation into a quadratic. **A quadratic has two roots.** The roots are the *open* and the *crossed* assembly configurations. The two configurations are correct geometry. A real linkage stays in one configuration.

## 2.4 · The Geometric View (the method the simulation uses)

There is an equal picture that is easier to see. The position of the crank end is known:

$$ A = \big(a\cos\theta_2,\; a\sin\theta_2\big), $$

The moving pivot $B$ must stay at the constant distance $b$ from $A$, because the coupler is rigid. It must also stay at the constant distance $c$ from the ground pivot $O_4$, because the rocker is rigid. As a result, $B$ is at the **intersection of two circles**. Two circles intersect at two points. These two points are the open and crossed pair from the algebra. The [four-bar simulation](sim-four-bar-linkage.html) uses this method in each frame.

## 2.5 · The Coupler Point and Its Curve

A point $P$ that is attached to the coupler moves with the coupler. Let $\hat{u}$ be the unit vector from $A$ to $B$, and let $\hat{u}_\perp$ be its perpendicular:

$$ \vec{P} = \vec{A} + p\,\hat{u} + q\,\hat{u}_\perp $$

When the crank turns, $P$ draws a **coupler curve**. These curves make the four-bar linkage very useful in design. Watt and Chebyshev used coupler points to draw almost-straight lines before linear rails were available.

## 2.6 · The Transmission Angle

A mechanism must move to a position, and it must also push well in that position. The **transmission angle** $\mu$ is the angle between the coupler and the rocker at $B$. Force transmission is best when $\mu$ is near $90^\circ$. The linkage binds when $\mu$ goes near $0^\circ$ or $180^\circ$. A good linkage keeps

$$ 40^\circ \lesssim \mu \lesssim 140^\circ $$

through the full cycle. In the simulation, the $\mu$ display becomes red when the linkage is near a bind.

---

*These notes are our own summary of standard planar-kinematics methods. They go with R. L. Norton, Design of Machinery. Read them with the position-analysis chapter.*
