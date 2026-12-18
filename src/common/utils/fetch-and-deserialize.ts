// @oagen-ignore-file
import { WorkOS } from '../../workos';
import {
  GetOptions,
  List,
  ListResponse,
  PaginationOptions,
} from '../interfaces';
import { deserializeList } from '../serializers';

const setDefaultOptions = (options?: PaginationOptions): PaginationOptions => {
  return {
    ...options,
    order: options?.order || 'desc',
  };
};

export const fetchAndDeserialize = async <T, U>(
  workos: WorkOS,
  endpoint: string,
  deserializeFn: (data: T) => U,
  options?: PaginationOptions,
  requestOptions?: GetOptions,
): Promise<List<U>> => {
  const { data } = await workos.get<ListResponse<T>>(endpoint, {
    // Events are always returned oldest first and accept only an after cursor.
    query: endpoint === '/events' ? options : setDefaultOptions(options),
    ...requestOptions,
  });

  return deserializeList(data, deserializeFn);
};
