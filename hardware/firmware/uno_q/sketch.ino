#include <Arduino_RouterBridge.h>

void set_led(bool on) {
  digitalWrite(LED_BUILTIN, on ? LOW : HIGH);  // flip if inverted
}

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Bridge.begin();
  Bridge.provide("set_led", set_led);
}

void loop() {
  Bridge.notify("sensor", analogRead(A0));
  delay(1000);
}
