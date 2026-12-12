for engine in chromium webkit;do for size in 32 24;do (
 node check.mjs "$engine" "$size" > "$engine-$size.log" 2>&1
 echo $? > "$engine-$size.exit"
 tail -2 "$engine-$size.log" | cut -c1-230
)& done;done
wait
