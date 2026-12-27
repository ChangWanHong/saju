// 글꼴은 화면을 붙잡지 않도록 나중에 얹는다. 못 받으면 기기에 있는 고딕으로 보인다.
import { byId, h } from './dom.js';

export const loadFont = () => document.head.append(h('link', { rel: 'stylesheet', href: byId('font').href }));
