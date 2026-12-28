export default {
  name: 'snowflake-sql',
  scopeName: 'source.snowflake-sql',
  embeddedLangs: ['sql'],
  patterns: [
    {
      match: '(?i)(CREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:(?:TEMPORARY|TRANSIENT|DYNAMIC)\\s+)?(?:TABLE|SCHEMA|DATABASE|VIEW)\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?)([A-Z_$][A-Z0-9_$]*(?:\\.[A-Z_$][A-Z0-9_$]*)*\\b)',
      captures: {
        1: { name: 'keyword.control.sql' },
        2: { name: 'meta.snowflake.qualified-identifier' },
      },
    },
    {
      match: '(?i)\\b(METADATA)(\\$)([A-Z_][A-Z0-9_$]*)\\b',
      captures: {
        1: { name: 'support.variable.sql' },
      },
    },
    {
      match: '@(?:~|[\\w$.-]+)(?:/[\\w$.-]+)*',
      name: 'meta.snowflake.stage-path',
    },
    {
      match: '\\$[0-9]+\\b',
      name: 'meta.snowflake.stage-column',
    },
    {
      begin: '\\$\\$',
      end: '\\$\\$',
      name: 'string.quoted.other.snowflake.sql',
    },
    {
      match: '(?i)\\b(TYPE|FIELD_DELIMITER|COMPRESSION|MULTI_LINE|ON_ERROR|TARGET_LAG)(\\s*=\\s*)([A-Z_][A-Z0-9_$]*)\\b',
      captures: {
        1: { name: 'keyword.control.sql' },
        3: { name: 'variable.parameter.value.snowflake.sql' },
      },
    },
    {
      match: '(?i)\\b(?:WAREHOUSE|LIST|FILE|FORMAT|FILE_FORMAT|FORMAT_NAME|ON_ERROR|TYPE|CSV|FIELD_DELIMITER|NONE|COMPRESSION|MULTI_LINE|FALSE|TEMPORARY|OVERWRITE|TARGET_LAG|LATERAL|REFRESH|STRING)\\b',
      name: 'keyword.control.sql',
    },
    {
      match: '(?i)\\b(?:ACCUMULATE|POSITION|SUBSTR|FLATTEN|ARRAY_GENERATE_RANGE|LENGTH|MOD|DECODE|BITOR_AGG|LISTAGG|IFF)\\b(?=\\s*\\()',
      name: 'support.function.sql',
    },
    {
      match: '(?i)\\b(QUALIFY|MATCH_RECOGNIZE)\\b',
      name: 'keyword.control.sql',
    },
    {
      match: '(?i)\\b[A-Z_$][A-Z0-9_$]*\\.[A-Z_$][A-Z0-9_$]*\\b',
      name: 'meta.snowflake.qualified-identifier',
    },
    { include: 'source.sql' },
  ],
};
