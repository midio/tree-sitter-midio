module.exports = grammar({
  name: 'midio',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  word: $ => $.identifier,

  conflicts: $ => [
    [$._connection_source, $._expression],
    [$.instance_declaration],
    [$.func_declaration_short, $.function_declaration],
    [$.parameter_declaration],
    [$.input_declaration],
    [$.output_declaration],
  ],

  rules: {
    source_file: $ => repeat($._top_level_declaration),

    _top_level_declaration: $ => choice(
      $.import_statement,
      $.module_declaration,
      $.type_declaration,
      $.function_declaration,
      $.extern_function_declaration,
      $.event_declaration,
      $.extern_event_declaration,
      $.instance_declaration,
      $.data_instance_declaration,
      $.func_declaration_short,
      $.connection_statement,
    ),

    // Comments
    comment: $ => token(seq('//', /.*/)),

    // Import statements
    import_statement: $ => seq(
      'import',
      '(',
      field('path', $.string),
      ',',
      field('name', $.identifier),
      ')',
    ),

    // Module declarations
    module_declaration: $ => seq(
      'module',
      optional($.attributes),
      field('name', $.identifier),
      '{',
      repeat($._module_member),
      '}',
    ),

    _module_member: $ => choice(
      $.type_declaration,
      $.function_declaration,
      $.extern_function_declaration,
      $.event_declaration,
      $.extern_event_declaration,
      $.instance_declaration,
      $.data_instance_declaration,
      $.func_declaration_short,
      $.module_declaration,
      $.connection_statement,
    ),

    // Type declarations
    type_declaration: $ => seq(
      'type',
      field('name', $.identifier),
      field('type', $._type),
    ),

    // Function declarations
    func_declaration_short: $ => seq(
      'func',
      field('name', $.identifier),
      '{',
      repeat(choice(
        $.input_declaration,
        $.output_declaration,
        $.instance_declaration,
        $.data_instance_declaration,
        $.connection_statement,
      )),
      '}',
    ),

    function_declaration: $ => seq(
      'func',
      optional($.attributes),
      field('name', $.identifier),
      '{',
      repeat(choice(
        $.parameter_declaration,
        $.input_declaration,
        $.output_declaration,
        $.instance_declaration,
        $.data_instance_declaration,
        $.connection_statement,
      )),
      '}',
    ),

    extern_function_declaration: $ => seq(
      'extern',
      'func',
      optional($.attributes),
      field('name', $.identifier),
      '{',
      repeat(choice(
        $.parameter_declaration,
        $.input_declaration,
        $.output_declaration,
      )),
      '}',
    ),

    // Event declarations
    event_declaration: $ => seq(
      'event',
      optional($.attributes),
      field('name', $.identifier),
      '{',
      repeat(choice(
        $.parameter_declaration,
        $.output_declaration,
      )),
      '}',
    ),

    extern_event_declaration: $ => seq(
      'extern',
      'event',
      optional($.attributes),
      field('name', $.identifier),
      '{',
      repeat(choice(
        $.parameter_declaration,
        $.output_declaration,
      )),
      '}',
    ),

    // Parameter declarations
    parameter_declaration: $ => seq(
      'parameter',
      optional($.attributes),
      optional(field('name', $.identifier)),
    ),

    // Input/Output declarations
    input_declaration: $ => seq(
      'in',
      optional($.attributes),
      choice(
        seq('trigger', optional($.trigger_modifiers)),
        seq('property', optional(seq('(', optional($._type), ')'))),
      ),
      optional(field('name', $.identifier)),
    ),

    output_declaration: $ => seq(
      'out',
      optional($.attributes),
      choice(
        seq('trigger', optional($.trigger_modifiers)),
        seq('property', optional(seq('(', optional($._type), ')'))),
      ),
      optional(field('name', $.identifier)),
    ),

    trigger_modifiers: $ => seq(
      '(',
      sep1($.trigger_modifier, ','),
      ')',
    ),

    trigger_modifier: $ => choice(
      seq('consumes', ':', $._type),
      seq('produces', ':', $._type),
      seq('borrows', ':', $._type),
    ),

    // Instance declarations
    instance_declaration: $ => seq(
      optional($.attributes),
      'instance',
      optional(seq('(', optional($.instance_params), ')')),
      optional(field('name', $.identifier)),
      field('type', $.qualified_identifier),
      optional(seq(
        '{',
        optional($.parameter_values),
        '}',
      )),
    ),

    data_instance_declaration: $ => seq(
      optional($.attributes),
      'data_instance',
      optional(seq('(', optional($.instance_params), ')')),
      optional(field('name', $.identifier)),
      '=',
      field('value', $._expression),
    ),

    instance_params: $ => sep1($.instance_param, ','),

    instance_param: $ => seq(
      field('key', $.identifier),
      ':',
      field('value', $._expression),
    ),

    parameter_values: $ => sep1($.parameter_value, ','),

    parameter_value: $ => seq(
      field('key', $.identifier),
      ':',
      field('value', $._expression),
    ),

    // Connection statements
    connection_statement: $ => seq(
      field('source', $._connection_source),
      '->',
      field('target', $._connection_target),
    ),

    _connection_source: $ => choice(
      $._expression,
      $.qualified_identifier,
    ),

    _connection_target: $ => seq(
      $.qualified_identifier,
      optional(seq('.', $.identifier)),
    ),

    // Attributes
    attributes: $ => seq(
      '(',
      sep1($.attribute, ','),
      ')',
    ),

    attribute: $ => seq(
      field('key', choice($.identifier, $.string)),
      ':',
      field('value', $._expression),
    ),

    // Types
    _type: $ => choice(
      $.type_identifier,
      $.generic_type,
      $.union_type,
      $.qualified_type,
      $.type_keyword,
    ),

    type_identifier: $ => choice(
      'String',
      'Number',
      'Bool',
      'List',
      'Map',
      'Any',
      'Null',
      'Opaque',
      'Buffer',
      'Function',
    ),

    qualified_type: $ => seq(
      $.identifier,
      repeat1(seq('.', $.identifier)),
    ),

    generic_type: $ => seq(
      field('base', choice($.type_identifier, $.identifier)),
      '<',
      field('param', sep1($._type, ',')),
      '>',
    ),

    union_type: $ => prec.left(seq(
      $._type,
      'or',
      $._type,
    )),

    type_keyword: $ => seq(
      'type',
      choice($.identifier, $.qualified_type),
    ),

    // Expressions
    _expression: $ => choice(
      $.string,
      $.number,
      $.boolean,
      $.null,
      $.list,
      $.object,
      $.identifier,
      $.backtick_identifier,
      $.qualified_identifier,
    ),

    string: $ => seq(
      '"',
      repeat(choice(
        token.immediate(prec(1, /[^"\\]+/)),
        $.escape_sequence,
      )),
      '"',
    ),

    escape_sequence: $ => token.immediate(seq(
      '\\',
      choice(
        /["\\/bfnrt]/,
        /u[0-9a-fA-F]{4}/,
        /u\{[0-9a-fA-F]+\}/,
      ),
    )),

    number: $ => {
      const decimal_digits = /[0-9]+/;
      const decimal = seq(
        optional('-'),
        decimal_digits,
        optional(seq('.', decimal_digits)),
        optional(seq(/[eE]/, optional(/[+-]/), decimal_digits)),
      );
      return token(decimal);
    },

    boolean: $ => choice('true', 'false'),

    null: $ => 'null',

    list: $ => seq(
      '[',
      optional(sep1($._expression, ',')),
      optional(','),
      ']',
    ),

    object: $ => seq(
      '{',
      optional(sep1($.object_field, ',')),
      optional(','),
      '}',
    ),

    object_field: $ => seq(
      field('key', choice($.identifier, $.string)),
      ':',
      field('value', $._expression),
    ),

    // Identifiers
    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    backtick_identifier: $ => seq(
      '`',
      /[^`]+/,
      '`',
    ),

    qualified_identifier: $ => prec.left(seq(
      choice($.identifier, $.backtick_identifier),
      repeat1(seq('.', choice($.identifier, $.backtick_identifier))),
    )),
  },
});

// Helper function to create comma-separated lists
function sep1(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)));
}
