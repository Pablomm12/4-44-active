(() => {
  const { schema, fields, products, poster } = window.ACTIVE444_HOME_EDITOR;
  const { createElement: h, useState } = wp.element;
  const { registerBlockType } = wp.blocks;
  const { useBlockProps, InnerBlocks, MediaUpload, MediaUploadCheck } = wp.blockEditor;
  const { Button, Modal, SearchControl, ToggleControl } = wp.components;
  const { useSelect } = wp.data;

  function TextField({ name, value, onChange, className = '' }) {
    const [label, , type] = fields[name];
    const tag = type === 'textarea' ? 'textarea' : 'input';
    return h('label', { className: 'active444-field ' + className },
      h('span', {}, label.replace(' (Enter cambia de línea)', '')),
      h(tag, {
        value,
        rows: tag === 'textarea' ? 2 : undefined,
        onChange: (event) => onChange(event.target.value),
      })
    );
  }

  function MediaField({ name, id, setId }) {
    const attachment = useSelect((select) => id ? select('core').getMedia(id) : null, [id]);
    const [error, setError] = useState('');
    const isVideo = name === 'video';
    const label = isVideo ? 'video' : 'imagen de portada';
    return h('div', { className: 'active444-media' },
      h(MediaUploadCheck, {},
        h(MediaUpload, {
          value: id || undefined,
          allowedTypes: isVideo ? ['video/mp4'] : ['image'],
          onSelect: (media) => {
            if (isVideo && media.mime !== 'video/mp4' && media.mime_type !== 'video/mp4') {
              setError('Elige un archivo de video MP4.');
              return;
            }
            setError('');
            setId(media.id);
          },
          render: ({ open }) => h(Button, { variant: 'secondary', onClick: open }, 'Cambiar ' + label),
        })
      ),
      h('span', {}, attachment?.title?.rendered || (id ? 'Archivo elegido' : 'Original de la marca')),
      id > 0 && h(Button, { variant: 'tertiary', onClick: () => { setError(''); setId(0); } }, 'Usar original'),
      error && h('p', { role: 'alert' }, error)
    );
  }

  function Featured({ ids, setIds }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const byId = new Map(products.map((product) => [product.id, product]));
    const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const matches = products.filter((product) => !ids.includes(product.id) && normalize(product.name).includes(normalize(query.trim())));

    function move(index, direction) {
      const next = [...ids];
      const target = index + direction;
      [next[index], next[target]] = [next[target], next[index]];
      setIds(next);
    }

    return h('div', { className: 'active444-featured' },
      h('p', {}, ids.length ? 'Estas prendas aparecen primero en Selección 4.44.' : 'La colección usa el orden de WooCommerce.'),
      h(Button, { variant: 'secondary', onClick: () => { setQuery(''); setOpen(true); } }, 'Elegir prendas destacadas'),
      ids.length > 0 && h('ol', {},
        ...ids.map((id, index) => {
          const name = byId.get(id)?.name || 'Prenda no disponible';
          return h('li', { key: id },
            h('span', {}, name),
            h(Button, { onClick: () => move(index, -1), disabled: index === 0, label: 'Subir ' + name }, '↑'),
            h(Button, { onClick: () => move(index, 1), disabled: index === ids.length - 1, label: 'Bajar ' + name }, '↓'),
            h(Button, { onClick: () => setIds(ids.filter((value) => value !== id)), label: 'Quitar ' + name }, 'Quitar')
          );
        })
      ),
      open && h(Modal, { title: 'Elegir prendas destacadas', onRequestClose: () => setOpen(false) },
        h(SearchControl, { label: 'Buscar prendas', value: query, onChange: setQuery }),
        h('ul', { className: 'active444-featured-results' },
          ...matches.slice(0, 25).map((product) => h('li', { key: product.id },
            h('img', { src: product.image, alt: '', width: 36, height: 44 }),
            h('span', {}, product.name),
            h(Button, { variant: 'secondary', onClick: () => setIds([...ids, product.id]), label: 'Añadir ' + product.name }, 'Añadir')
          ))
        ),
        matches.length === 0 && h('p', {}, 'No hay más prendas que coincidan.'),
        matches.length > 25 && h('p', {}, 'Usa la búsqueda para encontrar las demás prendas.'),
        h(Button, { variant: 'primary', onClick: () => setOpen(false) }, 'Listo')
      )
    );
  }

  function EditSection({ section, attributes, setAttributes }) {
    const posterFile = useSelect((select) => attributes.poster ? select('core').getMedia(attributes.poster) : null, [attributes.poster]);
    const blockProps = useBlockProps({ className: 'active444-editor-section active444-editor-' + section });
    const text = (name, className) => h(TextField, {
      name, className, value: attributes[name], onChange: (value) => setAttributes({ [name]: value }),
    });
    const media = (name) => h(MediaField, { name, id: attributes[name], setId: (id) => setAttributes({ [name]: id }) });
    if (section === 'hero') {
      return h('section', blockProps,
        text('announcement', 'active444-editor-announcement'),
        h('div', { className: 'active444-editor-cover' },
          h('img', { src: posterFile?.source_url || poster, alt: '' }),
          h('div', { className: 'active444-editor-copy' },
            text('hero_title', 'active444-editor-title'), text('hero_copy'), text('hero_button', 'active444-editor-cta')
          )
        ),
        h('div', { className: 'active444-editor-media-actions' }, media('video'), media('poster')),
        h('p', { className: 'active444-editor-hint' }, 'Usa Vista previa para ver el video en movimiento.')
      );
    }
    if (section === 'coleccion') {
      return h('section', blockProps,
        text('collection_title', 'active444-editor-title'),
        h(Featured, { ids: attributes.featuredIds, setIds: (featuredIds) => setAttributes({ featuredIds }) })
      );
    }
    return h('section', blockProps,
      text('manifesto_title', 'active444-editor-title'),
      text('manifesto_copy'),
      h(ToggleControl, {
        label: 'Mostrar esta sección en la tienda',
        checked: !attributes.hidden,
        onChange: (shown) => setAttributes({ hidden: !shown }),
      }),
      h(InnerBlocks, { allowedBlocks: ['core/paragraph', 'core/image'], templateLock: false })
    );
  }

  for (const [section, block] of Object.entries(schema)) {
    registerBlockType('active444/' + section, {
      apiVersion: 3,
      title: block.title,
      icon: block.icon,
      category: 'design',
      attributes: block.attributes,
      supports: { html: false, multiple: false, inserter: false },
      edit: (props) => h(EditSection, { ...props, section }),
      save: () => block.extraContent ? h(InnerBlocks.Content) : null,
    });
  }
})();
