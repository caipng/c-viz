import index from '/home/uylulu/c-viz/c-viz/src/index'

const code = 
`
int main() {
    float some = 1.6;
  }
`

const result = index.run(code);

console.log(result);