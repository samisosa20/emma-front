import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useParams } from "next/navigation";
import { toast } from "react-toastify";

import { eventSchema } from "@/share/validation";

import {
  usePostApiEvents,
  usePutApiEventsId,
  useGetApiEventsId,
  useDeleteApiEventsId,
} from "@@@/endpoints/event/event";

const useEventCreate = () => {
  const router = useRouter();
  const param = useParams();

  const title = param?.id ? "Edicion de eventos" : "Creacion de eventos";

  const { handleSubmit, control, reset } = useForm({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      name: "",
      type: "",
      endEvent: "",
    },
  });

  const mutation = usePostApiEvents();

  const mutationEdit = usePutApiEventsId();
  const mutationDelete = useDeleteApiEventsId();

  const { data, refetch } = useGetApiEventsId(String(param?.id || ""), {
    query: {
      enabled: !!param?.id,
    },
  });

  const onDelete = (onSuccess?: () => void) => {
    if (param.id) {
      mutationDelete.mutate(
        { id: String(param.id) },
        {
          onSuccess: () => {
            toast.success("Evento eliminado con éxito");
            onSuccess?.();
            router.push("/events");
          },
          onError: (error) => {
            toast.error(error.message);
          },
        }
      );
    }
  };

  const onSubmit = (data: any) => {
    const formData = {
      ...data,
    };
    if (param.id) {
      mutationEdit.mutate(
        {
          data: formData,
          id: String(param.id),
        },
        {
          onSuccess: () => {
            toast.success("Evento editado con exito");
            router.back();
          },
          onError: (error) => {
            toast.error(error.message);
            router.back();
          },
        }
      );
    } else {
      mutation.mutate(
        {
          data: formData,
        },
        {
          onSuccess: () => {
            toast.success("Evento creado con exito");
            router.back();
          },
          onError: (error) => {
            toast.error(error.message);
            router.back();
          },
        }
      );
    }
  };

  const listMovements = useMemo(() => data?.movements ?? [], [data?.movements]);
  const listCategories = useMemo(
    () => data?.categories ?? [],
    [data?.categories],
  );

  useEffect(() => {
    if (param?.id) {
      refetch();
    }
  }, [param?.id, refetch]);

  useEffect(() => {
    if (data) {
      reset({
        name: data.name,
        type: data.type,
        endEvent: data?.endEvent?.split("T")[0],
      });
    }
  }, [data, reset]);

  return {
    handleSubmit,
    onSubmit,
    control,
    title,
    listMovements,
    listCategories,
    data,
    onDelete,
  };
};

export default useEventCreate;
