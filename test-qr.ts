import qrcode from 'qrcode-terminal';
console.log('Testing generate...');
qrcode.generate('hello', { small: false });
console.log('Done!');
