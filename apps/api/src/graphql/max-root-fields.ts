import {
  type ASTVisitor,
  GraphQLError,
  type ValidationContext,
  type ValidationRule,
} from 'graphql';

// One HTTP request can hold any number of queries: `a: events … b: events …`.
// The rule runs when the text is checked, before the first resolver
export function maxRootFields(max: number): ValidationRule {
  return (context: ValidationContext): ASTVisitor => {
    const schema = context.getSchema();
    const roots = [schema.getQueryType(), schema.getMutationType()];
    let count = 0;
    return {
      // fragments are visited too, so a field cannot hide in one
      Field(node) {
        if (!roots.includes(context.getParentType() as never)) return;
        if (++count !== max + 1) return;
        context.reportError(
          new GraphQLError(`At most ${max} root fields in one request`, {
            nodes: node,
          }),
        );
      },
    };
  };
}
