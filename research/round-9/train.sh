set -eu
cd next/round9
for seed in 902 903; do
 ../byte/.venv/bin/python mini/train.py 48 "$seed" > mini/$seed.log
 node mini/check.mjs w48-$seed
done
