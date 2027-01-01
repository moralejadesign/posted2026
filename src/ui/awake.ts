// A phone that locks its screen stops the video halfway. Safari only allows this after a tap, and every browser drops it while the page is hidden, so it is asked for again at both moments.
export const stayAwake = () => {
  let lock: WakeLockSentinel | null = null
  let over = false
  const ask = () => {
    if (over || (lock && !lock.released) || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
    navigator.wakeLock.request('screen').then(
      (given) => {
        if (over || (lock && !lock.released)) void given.release()
        else lock = given
      },
      () => undefined,
    )
  }
  ask()
  document.addEventListener('visibilitychange', ask)
  document.addEventListener('click', ask)
  return () => {
    over = true
    document.removeEventListener('visibilitychange', ask)
    document.removeEventListener('click', ask)
    void lock?.release()
  }
}
