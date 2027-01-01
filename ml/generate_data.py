"""Independent synthetic robot runs. Each tick represents one minute."""
import numpy as np
import pandas as pd

FEATURES = "temperature vibration current velocity hours cycle load idle services dTemp dVib".split()
HORIZON = 10


def dataset():
    rng = np.random.default_rng(731)
    runs = []
    for machine in range(300):
        n = 100
        t = np.arange(n)
        load = rng.uniform(.25, .95) + .1*np.sin(t/6)
        velocity = rng.uniform(0, 2, n)
        wear = np.maximum(0, t-rng.integers(28, 86))/rng.uniform(20, 55)
        if rng.random() < .32:
            wear *= .18
        failure = np.argmax(wear >= rng.uniform(.85, 1.18))
        stop = failure or n-HORIZON
        # Transient load spikes can resemble wear without leading to failure.
        stress = wear + rng.uniform(0,.65)*np.exp(-((t-rng.integers(n))/4)**2)
        temp = 43+14*load+rng.normal(0,3)+stress*rng.uniform(13,30)+rng.normal(0,1,n)
        vib = .55+load+.13*velocity+stress*rng.uniform(2,5)+rng.normal(0,.21,n)
        frame = pd.DataFrame(dict(
            temperature=temp, vibration=vib,
            current=5+10*load+stress*4+rng.normal(0,1,n),
            velocity=velocity, hours=rng.uniform(50,8000)+t/60,
            cycle=rng.normal(192,4,n), load=load,
            idle=rng.uniform(0,150,n), services=rng.integers(0,12),
            dTemp=temp-np.roll(temp,5), dVib=vib-np.roll(vib,5),
            target=(failure>0) & (failure-t<=HORIZON),
            machine=machine, minute=machine*100+t))
        runs.append(frame.iloc[5:stop])
    return pd.concat(runs, ignore_index=True)
