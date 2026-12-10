// Sem janela de terminal no Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    cazatech_studio_lib::run()
}
