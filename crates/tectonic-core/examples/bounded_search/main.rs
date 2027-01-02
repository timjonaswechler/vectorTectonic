mod harness;
fn main() {
    let report = harness::controlled();
    println!("{}", serde_json::to_string(&report).unwrap());
    if !report.verified_control() {
        std::process::exit(1);
    }
}
