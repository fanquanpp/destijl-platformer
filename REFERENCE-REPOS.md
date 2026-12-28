# 玩法设计参考 · Design references

## iifor/doodleshooter

第三关的[抓钩](src/game/grapple.js)借鉴了按住收绳、松手保留动量的操作方式。绳索绷紧时，游戏会限制角色远离锚点的速度，保留切向速度来形成摆荡。

The [grapple](src/game/grapple.js) in level III takes its hold-to-reel and release-to-swing controls from iifor/doodleshooter. When the rope goes taut, it limits outward velocity while preserving tangential motion.

## speed-rouge

[角色移动](src/game/player.js)借鉴了跳跃顶点短暂停留、加速下落和保留动量的设计。[节奏平台和音符条](src/game/entities.js)则把定时桥与琴键踏板的想法融入了关卡节拍。

[Player movement](src/game/player.js) draws on speed-rouge’s brief hang time at the apex, faster falls and momentum retention. [Rhythm platforms and tone bars](src/game/entities.js) adapt its timed bridges and piano tiles to the beat of each level.

---

以上机制均由本项目独立实现。第三方素材及许可见[素材清单](assets/CREDITS.md)。

These mechanics were implemented independently for COMPOSITION. See [asset credits](assets/CREDITS.md) for third-party materials and licenses.
