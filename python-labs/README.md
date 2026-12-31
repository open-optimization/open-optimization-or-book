# Deterministic Operations Research · Python labs

Start with Lab 01 after Chapter 3. Labs 01–03 follow Chapter 4. The remaining labs are optional and independent. Each notebook starts from a fresh Python kernel.

Extract the entire ZIP first. Keep data/ next to the notebooks. Install Python 3.12 and open a terminal in the directory containing requirements.txt. Initial installation requires internet access. Run these commands one line at a time.

## Windows PowerShell

~~~
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m jupyter lab
~~~

## macOS or Linux

~~~
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m jupyter lab
~~~

Next time use only the last command. In JupyterLab open a notebook and choose the Python 3 kernel. Run each cell with Shift + Enter. To reset, restart the kernel and run from the top. The first three labs use the CBC solver bundled with PuLP 3.3.0. Lab 03 writes shipment-plan.csv in this folder. Keep a copy before rerunning if you edit it.

## Guide

- 01-product-mix.ipynb — Build and check the production model in Section 4.2.
- 02-transportation.ipynb — Build one capacity row per plant and one demand row per market in Sections 4.3–4.4.
- 03-spreadsheets.ipynb — Validate and solve the shipping model in Section 4.5 using the included Excel and CSV files.
- 04-numpy.ipynb — Use NumPy to check resource consumption after Section 4.2 or alongside the matrix appendix.
- 05-matplotlib.ipynb — Plot a feasible region with Matplotlib and connect Chapter 6 to the production example.
- 06-networkx.ipynb — Use NetworkX to check the hand calculation in Chapter 14, Exercises 14.1–14.2.
- 07-geopandas.ipynb — Map a feasible shipping plan with GeoPandas after Section 4.4. No map downloads are needed.

Open Optimization · Robert Hildebrand · Text CC BY-SA 4.0 · Code MIT
