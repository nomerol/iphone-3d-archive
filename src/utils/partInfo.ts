import type { CameraSpec, HoveredPart, IphoneModel } from '../types/iphone';

export function buildCameraPartInfo(
  cam: CameraSpec,
  anchor?: [number, number, number]
): HoveredPart {
  const details: { label: string; value: string }[] = [
    { label: 'Разрешение', value: cam.megapixels },
    { label: 'Матрица', value: cam.sensor },
    { label: 'Диафрагма', value: cam.aperture },
    { label: 'Фокусное', value: cam.focalLength },
  ];
  if (cam.zoom) {
    details.push({ label: 'Зум', value: cam.zoom });
  }
  details.push({ label: 'Стабилизация', value: cam.stabilization });

  return {
    id: cam.id,
    category: 'camera',
    title: cam.name,
    subtitle: cam.features.slice(0, 2).join(' · '),
    details,
    anchor,
  };
}

export function buildLidarPartInfo(anchor?: [number, number, number]): HoveredPart {
  return {
    id: 'lidar',
    category: 'sensor',
    title: 'Сканер LiDAR',
    subtitle: 'Лазерный дальномер Time-of-Flight (dToF)',
    details: [
      { label: 'Дальность', value: 'до 5 метров' },
      { label: 'Назначение', value: 'Мгновенный автофокус в темноте (до 6× быстрее)' },
      { label: 'Возможности', value: 'Ночные портреты, 3D-сканирование и AR' },
    ],
    anchor,
  };
}

export function buildFlashPartInfo(
  model: IphoneModel,
  flashlightOn: boolean,
  anchor?: [number, number, number]
): HoveredPart {
  const isAdaptive = model.year >= 2022;
  return {
    id: 'flash',
    category: 'flash',
    title: isAdaptive ? 'Адаптивная вспышка True Tone' : 'Вспышка True Tone (Slow Sync)',
    subtitle: flashlightOn ? 'Фонарик сейчас включён' : 'Нажмите «Фонарик» внизу для активации',
    details: [
      { label: 'Тип диодов', value: isAdaptive ? '9-сегментная адаптивная матрица LED' : 'Quad-LED True Tone' },
      { label: 'Управление', value: isAdaptive ? 'Автонастройка луча под фокусное расстояние' : 'Баланс цветовой температуры' },
    ],
    anchor,
  };
}

export function buildDisplayPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number]
): HoveredPart {
  const { display } = model;
  return {
    id: 'display',
    category: 'display',
    title: `Дисплей ${display.sizeInches}"`,
    subtitle: display.panelType,
    details: [
      { label: 'Разрешение', value: `${display.resolution} (${display.ppi} ppi)` },
      { label: 'Частота', value: display.refreshRate },
      { label: 'Яркость', value: display.peakBrightness },
      { label: 'Защита', value: display.protection },
    ],
    anchor,
  };
}

export function buildPortPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number]
): HoveredPart {
  const isUsbC = model.geometry.port === 'usb-c';
  const isProSpeed = isUsbC && (model.category === 'pro' || model.category === 'foldable');
  return {
    id: 'port',
    category: 'port',
    title: isUsbC ? 'Разъём USB-C' : 'Разъём Lightning',
    subtitle: isProSpeed ? 'USB 3.2 Gen 2 (до 10 Гбит/с)' : isUsbC ? 'USB 2.0 (до 480 Мбит/с)' : 'Фирменный 8-контактный порт Apple',
    details: [
      { label: 'Зарядка', value: model.battery.charging },
      { label: 'Аккумулятор', value: `${model.battery.capacityMah} мА·ч (видео до ${model.battery.videoPlaybackHours} ч)` },
    ],
    anchor,
  };
}

export function buildActionButtonPartInfo(
  model: IphoneModel,
  anchor?: [number, number, number]
): HoveredPart {
  const isAction = model.geometry.muteControl === 'action-button';
  return {
    id: 'action-button',
    category: 'control',
    title: isAction ? 'Кнопка Action Button' : 'Переключатель звонка/беззвучного режима',
    subtitle: isAction ? 'Настраиваемая кнопка быстрого действия' : 'Классический механический тумблер',
    details: isAction
      ? [
          { label: 'Функции', value: 'Фонарик, Камера, Тихий режим, Диктофон, Команды' },
          { label: 'Отклик', value: 'Тактильная отдача Taptic Engine' },
        ]
      : [{ label: 'Назначение', value: 'Мгновенное отключение звука с оранжевой меткой' }],
    anchor,
  };
}

export function buildCameraControlPartInfo(anchor?: [number, number, number]): HoveredPart {
  return {
    id: 'camera-control',
    category: 'control',
    title: 'Кнопка Camera Control',
    subtitle: 'Сенсорная сапфировая кнопка управления камерой',
    details: [
      { label: 'Сенсоры', value: 'Датчик силы нажатия + ёмкостной свайп' },
      { label: 'Возможности', value: 'Зум, экспозиция, глубина, стили, Visual Intelligence' },
    ],
    anchor,
  };
}

export function buildHingePartInfo(
  isOpen: boolean,
  anchor?: [number, number, number]
): HoveredPart {
  return {
    id: 'hinge',
    category: 'body',
    title: 'Прецизионный шарнир Duo',
    subtitle: isOpen ? 'Смартфон раскрыт (толщина 5.2 мм)' : 'Смартфон сложен без зазора (11.3 мм)',
    details: [
      { label: 'Материалы', value: 'Титан + углеволокно, нулевой зазор' },
      { label: 'Режимы', value: 'Плавная фиксация угла, поддержка режима Flex' },
    ],
    anchor,
  };
}
