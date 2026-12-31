from matplotlib import pyplot as plt

names = ["black", "green", "blue", "red",
         "cyan", "magenta", "yellow", "white"]
fig, ax = plt.subplots(figsize=(8, 4), layout="constrained")
ax.set_facecolor("#d4dae0")
for i, code in enumerate("kgbrcmyw"):
    ax.plot([0, 5], [i, i], color=code, linewidth=14)
labels = [f"{n} ({c})" for n, c in zip(names, "kgbrcmyw")]
ax.set_yticks(range(8), labels=labels)
ax.set(xlim=(0, 5), ylim=(-0.6, 7.6))
fig.savefig("colors.pdf")
plt.close(fig)
