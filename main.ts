type Fn = (...args: any[]) => any;

class EventEmitter {
  map = new WeakMap();

  on(obj: any, key: string | symbol, fn: Fn) {
    let events = this.map.get(obj);
    if (!this.map.get(obj)) {
      events = {};
      this.map.set(obj, events);
    }

    let callbacks = events[key];
    if (!callbacks) {
      callbacks = [];
      events[key] = callbacks;
    }

    if (!callbacks.includes(fn)) {
      callbacks.push(fn);
    }
  }

  emit(obj: any, key: string | symbol, ...args: any[]) {
    this.map.get(obj)?.[key]?.forEach((fn: Fn) => fn(...args));
  }
}

const em = new EventEmitter();

let currentFn: Fn | null = null;

const autorun = (fn: Fn) => {
  const warpFn = () => {
    currentFn = warpFn;
    fn();
    currentFn = null;
  };
  warpFn();
};

const observable = (obj: any) => {
  return new Proxy(obj, {
    get(target, key) {
      if (typeof target[key] === "object" && target[key] !== null) {
        return observable(target[key]);
      }

      if (currentFn) {
        em.on(target, key, currentFn);
      }

      return target[key];
    },
    set(target, key, value) {
      if (target[key] !== value) {
        target[key] = value;
        em.emit(target, key);
      }

      return true;
    },
  });
};

const store = observable({ a: 1, b: { c: 1 } });

autorun(() => {
  if (store.a === 2) {
    console.log(store.b.c);
  }
});

store.a = 2; // 1
store.b.c = 5; // 5
store.b.c = 6; // 6
