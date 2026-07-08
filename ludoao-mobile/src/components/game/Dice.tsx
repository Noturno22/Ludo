import React, { useEffect, useRef, useMemo } from "react";
import {
  View,
  Animated,
  Easing,
  TouchableOpacity,
} from "react-native";
import { cn } from "../../lib/utils";

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

interface DiceProps {
  value: number | null;
  rolling: boolean;
  disabled?: boolean;
  onPress?: () => void;
  size?: number;
}

export function Dice({
  value,
  rolling,
  disabled,
  onPress,
  size = 64,
}: DiceProps) {
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const [displayValue, setDisplayValue] = React.useState(1);
  const prevRolling = useRef(false);

  useEffect(() => {
    if (rolling) {
      setDisplayValue(Math.floor(Math.random() * 6) + 1);
      const interval = setInterval(() => {
        setDisplayValue(Math.floor(Math.random() * 6) + 1);
      }, 80);

      // Shake animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 1,
            duration: 60,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -1,
            duration: 60,
            useNativeDriver: true,
          }),
        ]),
        { iterations: 10 }
      ).start();

      prevRolling.current = true;
      return () => clearInterval(interval);
    } else {
      if (prevRolling.current && value) {
        setDisplayValue(value);
      }
      shakeAnim.setValue(0);
      prevRolling.current = false;
    }
  }, [rolling, value]);

  const rotateZ = shakeAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-8deg", "8deg"],
  });

  const inner = size * 0.72;
  const pipSize = inner * 0.14;
  const padding = inner * 0.15;

  const pipPositions = useMemo(() => {
    const positions: { row: number; col: number }[] = [];
    for (let i = 0; i < 9; i++) {
      positions.push({ row: Math.floor(i / 3), col: i % 3 });
    }
    return positions;
  }, []);

  const activePips = PIP_LAYOUTS[displayValue] || [];
  const isRolled = !!value && !rolling;
  const bgColor = isRolled
    ? "#D4A843"
    : "#334155";

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || rolling}
      activeOpacity={0.7}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        backgroundColor: bgColor,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: isRolled ? "#FFD700" : "transparent",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: isRolled ? 0.5 : 0,
        shadowRadius: 10,
        elevation: isRolled ? 8 : 0,
      }}
    >
      <Animated.View
        style={{
          width: inner,
          height: inner,
          transform: rolling ? [{ rotateZ }] : [],
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            flexWrap: "wrap",
            padding,
          }}
        >
          {pipPositions.map((pos, idx) => {
            const pipIdx = idx + 1;
            const isActive = activePips.includes(pipIdx);
            return (
              <View
                key={idx}
                style={{
                  width: "33.33%",
                  height: "33.33%",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isActive && (
                  <View
                    style={{
                      width: pipSize,
                      height: pipSize,
                      borderRadius: pipSize / 2,
                      backgroundColor: isRolled ? "#1a1a2e" : "#FFD700",
                    }}
                  />
                )}
              </View>
            );
          })}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}
