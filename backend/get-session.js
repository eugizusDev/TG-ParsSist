/**
 * Утилита для получения Telegram Session String
 *
 * Использование:
 * node get-session.js
 *
 * После получения session string, скопируйте его и добавьте аккаунт
 * через веб-интерфейс или API
 */

const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const input = require('input');

console.log('='.repeat(60));
console.log('   Telegram Session String Generator');
console.log('='.repeat(60));
console.log();

async function main() {
  try {
    // Запрос credentials
    console.log('Для получения session string вам понадобятся:');
    console.log('1. Telegram API ID и API Hash (получить на https://my.telegram.org)');
    console.log('2. Номер телефона Telegram аккаунта');
    console.log('3. Код подтверждения из Telegram');
    console.log();

    const phoneNumber = await input.text('Введите номер телефона (с кодом страны, например +79991234567): ');
    const apiIdInput = await input.text('Введите API ID: ');
    const apiHash = await input.text('Введите API Hash: ');

    const apiId = parseInt(apiIdInput);

    if (!phoneNumber || !apiId || !apiHash) {
      console.error('❌ Все поля обязательны!');
      process.exit(1);
    }

    console.log();
    console.log('Подключение к Telegram...');

    // Создание клиента с пустой сессией
    const stringSession = new StringSession('');
    const client = new TelegramClient(stringSession, apiId, apiHash, {
      connectionRetries: 5,
    });

    await client.start({
      phoneNumber: async () => phoneNumber,
      password: async () => {
        const hasPassword = await input.text('У аккаунта есть 2FA пароль? (y/n): ');
        if (hasPassword.toLowerCase() === 'y') {
          return await input.text('Введите 2FA пароль: ');
        }
        return '';
      },
      phoneCode: async () => {
        console.log();
        console.log('📱 Код подтверждения отправлен в Telegram');
        return await input.text('Введите код из Telegram: ');
      },
      onError: (err) => console.error('⚠️  Ошибка:', err.message),
    });

    console.log();
    console.log('✅ Успешная авторизация!');
    console.log();

    // Получение информации о пользователе
    const me = await client.getMe();
    console.log('👤 Авторизован как:');
    console.log(`   Имя: ${me.firstName} ${me.lastName || ''}`);
    console.log(`   Username: @${me.username || 'не установлен'}`);
    console.log(`   Phone: ${me.phone}`);
    console.log(`   User ID: ${me.id}`);
    console.log();

    // Сохранение session string
    const sessionString = client.session.save();

    console.log('='.repeat(60));
    console.log('   SESSION STRING (скопируйте полностью):');
    console.log('='.repeat(60));
    console.log();
    console.log(sessionString);
    console.log();
    console.log('='.repeat(60));
    console.log();

    console.log('📋 Сохраните эти данные для добавления аккаунта:');
    console.log();
    console.log(`Phone Number: ${phoneNumber}`);
    console.log(`API ID: ${apiId}`);
    console.log(`API Hash: ${apiHash}`);
    console.log(`Session String: ${sessionString}`);
    console.log();

    // Сохранение в файл
    const fs = require('fs');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `session_${phoneNumber.replace(/\+/g, '')}_${timestamp}.txt`;

    const fileContent = `
Telegram Account Session
========================
Phone Number: ${phoneNumber}
API ID: ${apiId}
API Hash: ${apiHash}
Session String: ${sessionString}
User: ${me.firstName} ${me.lastName || ''} (@${me.username || 'N/A'})
User ID: ${me.id}
Generated: ${new Date().toISOString()}
`;

    fs.writeFileSync(filename, fileContent);

    console.log(`💾 Данные сохранены в файл: ${filename}`);
    console.log();
    console.log('⚠️  ВАЖНО:');
    console.log('   - Храните session string в безопасности!');
    console.log('   - Не передавайте его третьим лицам!');
    console.log('   - С помощью session string можно получить полный доступ к аккаунту!');
    console.log();

    await client.disconnect();

    console.log('✅ Готово! Теперь добавьте аккаунт в TG Lead Hunter Pro');
    console.log();

  } catch (error) {
    console.error();
    console.error('❌ Ошибка при получении session string:');
    console.error(error.message);
    console.error();

    if (error.message.includes('PHONE_CODE_INVALID')) {
      console.error('Неверный код подтверждения. Попробуйте еще раз.');
    } else if (error.message.includes('SESSION_PASSWORD_NEEDED')) {
      console.error('Требуется 2FA пароль. Запустите скрипт заново и введите пароль.');
    } else if (error.message.includes('PHONE_NUMBER_INVALID')) {
      console.error('Неверный формат номера телефона. Используйте формат: +79991234567');
    } else if (error.message.includes('API_ID_INVALID')) {
      console.error('Неверный API ID или API Hash. Проверьте данные на https://my.telegram.org');
    }

    process.exit(1);
  }
}

// Запуск
main().catch(console.error);
