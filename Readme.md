#Backstory
This is a project that i'm passionate about (web performance).  I decided that I needed to learn claude code so I set out trying to get good with it.  This project is trying to take jquery and transpile it into native vanilla js.  I put the Prompt in Prompt.md and this first iteration didnt' come out so good.

Things to try for next time are:
- Be Specific
  - The code engine needs to be specified as more in depth instructions.
  - I'm going to start with the basics of how I want the code to be function wise (e.g. cyclomatic complexit of less than 10 etc).
  - then go for the overall functionality (an engine that we can use to parse js and then output to vanilla js)


# jQuery to Vanilla JS Converter

A TypeScript-based tool that converts jQuery code to vanilla JavaScript using Babel AST parsing.

## Features

- ✨ Comprehensive jQuery method support
- 🔄 Processes both separate and inline HTML/JS/CSS files
- 💬 Preserves code comments
- 🎯 Modern ES6+ output
- ⚠️ Adds TODO comments for manual conversion needs
- 📝 Detailed warnings and conversion reports
- 🔧 CLI and programmatic API

## Installation

```bash
npm install
npm run build
```

## Usage

### CLI

Convert files using glob patterns:

```bash
# Convert all HTML and JS files in current directory
npm start

# Convert specific files
npm start src/**/*.js public/index.html

# Specify output directory
npm start src/**/*.js -o ./output

# Convert single file to stdout
npm start file path/to/script.js
```

### CLI Options

- `-o, --output <dir>` - Output directory (default: `./converted`)
- `--no-comments` - Do not preserve comments
- `--no-es6` - Do not use ES6+ features
- `--no-todo` - Do not add TODO comments

### Programmatic API

```typescript
import { convertFile, convertFiles, convertJavaScript } from './dist/index';

// Convert a single file
const result = await convertFile('path/to/file.js');
console.log(result.code);

// Convert multiple files
const results = await convertFiles(['file1.js', 'file2.html']);

// Convert JavaScript string
const { code, warnings } = convertJavaScript('$("#id").addClass("active");', {
  preserveComments: true,
  useES6: true,
  outputDir: './converted',
  addTodoComments: true
});
```

## Supported jQuery Features

### DOM Selection

```javascript
// Before
$('#id')
$('.class')
$('div')
$('#id').find('.child')

// After
document.querySelector('#id')
document.querySelectorAll('.class')
document.querySelectorAll('div')
elem.querySelectorAll('.child')
```

### DOM Manipulation

```javascript
// Before
$('#id').html('<p>content</p>')
$('#id').text('text')
$('#id').append(element)
$('#id').remove()

// After
elem.innerHTML = '<p>content</p>'
elem.textContent = 'text'
elem.appendChild(element)
elem.remove()
```

### Attributes & Properties

```javascript
// Before
$('#id').attr('data-value', '123')
$('#id').prop('checked', true)
$('#id').val('input value')

// After
elem.setAttribute('data-value', '123')
elem.checked = true
elem.value = 'input value'
```

### CSS & Classes

```javascript
// Before
$('#id').addClass('active')
$('#id').removeClass('inactive')
$('#id').toggleClass('visible')
$('#id').hasClass('active')

// After
elem.classList.add('active')
elem.classList.remove('inactive')
elem.classList.toggle('visible')
elem.classList.contains('active')
```

### Event Handling

```javascript
// Before
$('#id').on('click', handler)
$('#id').click(handler)
$('#id').off('click', handler)

// After
elem.addEventListener('click', handler)
elem.addEventListener('click', handler)
elem.removeEventListener('click', handler)
```

### Document Ready

```javascript
// Before
$(document).ready(function() {
  // code
});

$(function() {
  // code
});

// After
document.addEventListener('DOMContentLoaded', function() {
  // code
});

document.addEventListener('DOMContentLoaded', function() {
  // code
});
```

### Traversal

```javascript
// Before
$('#id').parent()
$('#id').children()
$('#id').next()
$('#id').prev()
$('#id').closest('.container')

// After
elem.parentElement
elem.children
elem.nextElementSibling
elem.previousElementSibling
elem.closest('.container')
```

### Show/Hide

```javascript
// Before
$('#id').show()
$('#id').hide()
$('#id').toggle()

// After
elem.style.display = ''
elem.style.display = 'none'
elem.style.display = elem.style.display === 'none' ? '' : 'none'
```

## Manual Conversion Required

Some jQuery features require manual conversion and will be marked with TODO comments:

- **Animations**: `.fadeIn()`, `.fadeOut()`, `.slideDown()`, `.slideUp()`, `.animate()`
- **AJAX**: `$.ajax()`, `$.get()`, `$.post()` → Use Fetch API
- **Complex selectors**: jQuery-specific pseudo-selectors like `:visible`, `:hidden`
- **jQuery plugins**: Custom plugins need manual refactoring

## Example Conversion

### Input (jQuery)

```html
<!DOCTYPE html>
<html>
<head>
  <script src="jquery.min.js"></script>
  <script>
    $(document).ready(function() {
      $('#submit-btn').click(function() {
        var name = $('#name-input').val();
        $('#result').html('<p>Hello, ' + name + '</p>');
        $(this).addClass('clicked');
      });
    });
  </script>
</head>
<body>
  <input id="name-input" type="text">
  <button id="submit-btn">Submit</button>
  <div id="result"></div>
</body>
</html>
```

### Output (Vanilla JS)

```html
<!DOCTYPE html>
<html>
<head>
  <script>
    document.addEventListener('DOMContentLoaded', function() {
      const submitBtn = document.querySelector('#submit-btn');
      if (submitBtn) {
        submitBtn.addEventListener('click', function() {
          const nameInput = document.querySelector('#name-input');
          const result = document.querySelector('#result');
          if (nameInput && result) {
            const name = nameInput.value;
            result.innerHTML = '<p>Hello, ' + name + '</p>';
            submitBtn.classList.add('clicked');
          }
        });
      }
    });
  </script>
</head>
<body>
  <input id="name-input" type="text">
  <button id="submit-btn">Submit</button>
  <div id="result"></div>
</body>
</html>
```

## Project Structure

```
jquery-to-vanilla/
├── src/
│   ├── cli.ts                 # Command-line interface
│   ├── converter.ts           # Main JavaScript converter
│   ├── file-utils.ts          # File system utilities
│   ├── html-processor.ts      # HTML file processor
│   ├── index.ts               # Public API
│   ├── jquery-mappings.ts     # jQuery to vanilla mappings
│   ├── transformer.ts         # Babel AST transformer
│   └── types.ts               # TypeScript type definitions
├── dist/                      # Compiled JavaScript output
├── package.json
├── tsconfig.json
└── README.md
```

## Architecture

The converter uses a multi-step process:

1. **Parse**: Uses Babel parser to create an AST from JavaScript code
2. **Transform**: Traverses the AST and transforms jQuery calls to vanilla equivalents
3. **Generate**: Generates vanilla JavaScript code from the transformed AST
4. **Process**: For HTML files, extracts and converts inline scripts

### Key Components

- **JQueryTransformer**: Core AST transformation logic
- **jquery-mappings**: Maps jQuery methods to vanilla JS equivalents
- **html-processor**: Handles HTML files with inline scripts
- **converter**: Main conversion orchestrator

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run dev
```

## Limitations

- Complex jQuery plugins may not convert perfectly
- Animations require manual implementation with CSS transitions or Web Animations API
- Some edge cases with dynamic selectors need manual review
- AJAX calls should be manually reviewed and updated to use Fetch API

## Contributing

Contributions are welcome! Please ensure:

- Code follows TypeScript best practices
- Functions are small and composable
- Everything is documented concisely
- New jQuery methods are added to `jquery-mappings.ts`

## License

MIT
