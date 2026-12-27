// 故意违规夹具：any 直接当 string 传参，契约在调用点被绕过（FE-TS-002，warn）
declare function getPayload(): ReturnType<typeof JSON.parse>;

declare function takesName(name: string): void;

export function forwardNameUnsafe(): void {
  takesName(getPayload());
}
