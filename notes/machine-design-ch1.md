# Ch.1 · Kinematics and Mechanisms

This chapter gives the vocabulary of machines that move. It tells you what kinematics is, what a mechanism is, and how to count the degrees of freedom of a linkage. Read it with Chapter 1 of the course text.

## 1.1 · Kinematics and Kinetics

The two words are almost the same, but their meanings are different:

- **Kinematics** is the study of motion only. It gives the positions, the velocities, and the accelerations of the parts. It does not examine the causes of the motion.
- **Kinetics** (also called dynamics) is the study of the forces and the masses that cause the motion.

Newton's second law connects the two subjects. Force is equal to mass multiplied by acceleration:

$$ \mathbf{F} = m\,\mathbf{a} $$

The rotational form relates the torque to the angular acceleration through the mass moment of inertia:

$$ \mathbf{T} = I\,\boldsymbol{\alpha} $$

In design, do the kinematics first. Find the motion that the mechanism must make. Then do the kinetics. Use the forces from that motion to set the size of the parts.

## 1.2 · Mechanisms and Machines

A **mechanism** is an assembly of rigid bodies that makes a controlled, known motion. A **machine** is a mechanism, or a set of mechanisms, that transmits a large force or much energy. The parts and their names:

- **Link**: a rigid body. The link that does not move is the *ground*, or frame.
- **Joint** (kinematic pair): a connection that permits relative motion between two links. A pin or a slider permits one freedom. A pin in a slot permits two freedoms.
- **Kinematic chain**: a set of links and joints. Attach one link to the ground, and the chain becomes a mechanism.

## 1.3 · Degrees of Freedom (Mobility)

The **degrees of freedom** (DOF), or mobility $M$, is the number of independent inputs that give the mechanism one known position. For a planar mechanism, use the **Gruebler-Kutzbach** equation:

$$ M = 3(L - 1) - 2J_1 - J_2 $$

where

- $L$ is the number of links. This number includes the ground link.
- $J_1$ is the number of full joints (1 DOF: pins, sliders).
- $J_2$ is the number of half joints (2 DOF: pin in slot, roll-slide contact).

Each free planar link has 3 freedoms. The ground link loses all of its freedoms. Each joint removes the freedoms that it constrains. Apply this to the **four-bar linkage**: four links, four pin joints, no half joints:

$$ M = 3(4 - 1) - 2(4) - 0 = 9 - 8 = 1 $$

The result is one degree of freedom. Drive one link, and the full linkage moves in one known path. This is the reason the four-bar linkage is very common. One motor gives a known output.

> **Note:** Open the [interactive four-bar linkage](sim-four-bar-linkage.html). Turn the crank. The coupler point draws its curve, and the display shows the live transmission angle.

## 1.4 · Spatial Mobility and Our Robot Arm

In three dimensions, each free body has 6 freedoms. The spatial (Kutzbach) equation is:

$$ M = 6(L - 1) - \sum_{i=1}^{5} (6 - f_i)\,J_i $$

where $f_i$ is the number of freedoms that each type of joint permits. A revolute (pin) joint permits $f = 1$, so it removes 5 freedoms. Apply this to the six-axis arm on our homepage. It has 7 links, which include the ground, and 6 revolute joints:

$$ M = 6(7 - 1) - 5(6) = 36 - 30 = 6 $$

Six degrees of freedom are enough to put the tool at each position and each orientation in the workspace. This is the "6-DOF" in the homepage display. It is also the reason that inverse kinematics gets a full unit in this course. The problem has 6 inputs and 6 outputs. The solution for the joint angles that give a target pose can have more than one answer.

> **Note:** Open the [exploded view of the arm](sim-arm-exploded.html). Click each part. The view shows the 7 links and the 6 joints that give the 6 freedoms.

> **Note:** Open the [inverse-kinematics simulation](sim-inverse-kinematics.html). Drag the target. A two-link arm calculates its joint angles live. It shows the two solutions: elbow-up and elbow-down.

---

*These notes are our own summary of standard material. They go with R. L. Norton, Design of Machinery (the course text). Read them with Chapter 1.*
